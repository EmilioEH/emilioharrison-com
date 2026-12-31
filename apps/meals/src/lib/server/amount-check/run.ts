import { isLayoutWrittenByPerson, type HouseholdDoc } from '@emilio/culinary'
import { CHECK_AT_ONCE, type CheckedRecipe, type Choice, type Fix, type FixResult, type Overview, type ReadResult } from '$lib/amount-check/types'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { updateIndexEntryNonFatal } from '../normalize-recipe'
import { importRecipeFromUrl } from '../url-importer'
import { CORRECTED_FIELDS, correctRecipe, type CorrectedFields } from './correct'
import type { SavedRecipe } from './evidence'
import { checkRecipe } from './find'
import { openPhoto, pagePhotos, type OpenedPhoto } from './photos'
import { loadReadings, readRecipePhotos } from './readings'

/**
 * The check of amounts that lost their first number. Looking changes nothing. A correction only
 * happens for the lines a person picked, only on the version of the recipe they saw, and keeps what
 * was there before so it can be undone.
 *
 * Answers and old values go into two collections of their own, which the browser can't read.
 */
const ANSWERS = 'amount_answers'
const FIXES = 'amount_fixes'
const ANSWERS_AT_ONCE = 60

const CHECK_FIELDS = [
  'title', 'familyId', 'createdBy', 'createdAt', 'ingredients', 'steps', 'structuredIngredients',
  'sourceUrl', 'sourceImage', 'sourcePages', 'images', 'finishedImage', 'previousVersion', 'originalVersion',
] as const

type Status = 400 | 404 | 409 | 422 | 503
type Answer<T> = { status: 200; body: T } | { status: Status; body: { error: string } }

export interface Context {
  db: FirebaseRestService
  familyId: string
  uid: string
  now?: () => Date
}

interface StoredFix extends Omit<Fix, 'id'> {
  familyId: string
  fixedBy: string
  /** The changed fields before and after, as JSON. A field that wasn't there is null. */
  before: string
  after: string
  undoneAt?: string
}

const ok = <T>(body: T): Answer<T> => ({ status: 200, body })
const refuse = (status: Status, error: string) => ({ status, body: { error } }) as const

const RECIPE_ID = /^[\w-]{1,128}$/
export const isId = (value: unknown): value is string => typeof value === 'string' && RECIPE_ID.test(value)
export const isChoice = (value: unknown): value is Choice =>
  value === 'fix' || value === 'leave' || value === 'unsure'

async function membersOf({ db, familyId, uid }: Context): Promise<string[]> {
  const family = await db.getDocument<HouseholdDoc>('families', familyId)
  return [...new Set([uid, ...(Array.isArray(family?.members) ? family.members : [])])]
}

/** Everything this family sees in either app: the household's recipes and its members' own. */
function isOurs(recipe: SavedRecipe, familyId: string, members: readonly string[]): boolean {
  if (recipe.familyId) return recipe.familyId === familyId
  return !recipe.createdBy || members.includes(recipe.createdBy)
}

// --- Looking ---

export async function viewOverview(context: Context): Promise<Answer<Overview>> {
  const { db, familyId } = context
  const members = await membersOf(context)
  const select = { select: ['title', 'familyId', 'createdBy'] }
  const [byFamily, byMember, byNobody, answers, fixes, { store }] = await Promise.all([
    db.runQuery<SavedRecipe>('recipes', { field: 'familyId', op: 'EQUAL', value: familyId }, select),
    db.runQuery<SavedRecipe>('recipes', { field: 'createdBy', op: 'IN', value: members.slice(0, 30) }, select),
    db.runQuery<SavedRecipe>('recipes', { field: 'createdBy', op: 'EQUAL', value: null }, select),
    db.getDocument<{ answers?: Record<string, Choice> }>(ANSWERS, familyId),
    db.runQuery<StoredFix & { id: string }>(FIXES, { field: 'familyId', op: 'EQUAL', value: familyId }),
    loadReadings(db, familyId),
  ])
  const recipes = new Map(
    [...byFamily, ...byMember, ...byNobody]
      .filter((recipe) => isOurs(recipe, familyId, members))
      .map((recipe) => [recipe.id, { id: recipe.id, title: recipe.title?.trim() || 'Untitled recipe' }]),
  )
  return ok({
    recipes: [...recipes.values()].sort((a, b) => a.title.localeCompare(b.title)),
    answers: answers?.answers ?? {},
    fixes: fixes
      .filter((fix) => !fix.undoneAt)
      .map(viewFix)
      .sort((a, b) => b.fixedAt.localeCompare(a.fixedAt)),
    readings: store.readings,
    spentUsd: store.spentUsd,
  })
}

const viewFix = ({ id, recipeId, title, fixedAt, items, notInFormatted }: StoredFix & { id: string }): Fix => ({
  id, recipeId, title, fixedAt, items, notInFormatted: notInFormatted ?? [],
})

export async function checkRecipes(
  context: Context,
  ids: readonly string[],
): Promise<Answer<{ recipes: CheckedRecipe[] }>> {
  if (ids.length === 0 || ids.length > CHECK_AT_ONCE) return refuse(400, 'That request was not complete.')
  const [members, found] = await Promise.all([
    membersOf(context),
    context.db.getDocumentsWithVersion<SavedRecipe>('recipes', ids, CHECK_FIELDS),
  ])
  return ok({
    recipes: found
      .filter(({ data }) => isOurs(data, context.familyId, members))
      .map(({ data, updateTime }) => checkRecipe(data, updateTime).view),
  })
}

async function readOurs(context: Context, id: string) {
  const [members, found] = await Promise.all([
    membersOf(context),
    context.db.getDocumentWithVersion<SavedRecipe>('recipes', id),
  ])
  return found && isOurs(found.data, context.familyId, members) ? found : null
}

/** Reads the page a recipe came from, for the amounts that nothing else settles. */
export async function checkWithWebPage(
  context: Context,
  id: string,
  readPage: typeof importRecipeFromUrl = importRecipeFromUrl,
): Promise<Answer<{ recipe: CheckedRecipe; isRead: boolean }>> {
  const found = await readOurs(context, id)
  if (!found) return refuse(404, 'This recipe is gone.')
  const { data, updateTime } = found
  const url = checkRecipe(data, updateTime).view.sourceUrl
  let lines: string[] = []
  if (url) {
    try {
      const page = await readPage({ url })
      lines =
        page.ingredients.length > 0
          ? page.ingredients.map((item) => item.original ?? '')
          : page.sourceText.split('\n').filter((line) => line.length < 200)
    } catch {
      // The page is gone or doesn't let the app in. The amount stays open.
    }
  }
  return ok({ recipe: checkRecipe(data, updateTime, lines).view, isRead: lines.length > 0 })
}

/** Has Google's AI read the photos of one recipe's page. It costs money, so only a press starts it. */
export async function readPhotos(
  context: Context,
  request: { id: string; keys: readonly string[] },
  opts: Parameters<typeof readRecipePhotos>[3],
): Promise<Answer<ReadResult>> {
  if (!opts.apiKey) return refuse(503, 'Reading photos is not set up on the server.')
  const found = await readOurs(context, request.id)
  if (!found) return refuse(404, 'This recipe is gone.')
  return ok(await readRecipePhotos(context, found, request.keys, opts))
}

/** A photo that is kept inside the recipe itself. */
export async function readInlinePhoto(context: Context, id: string, page: number): Promise<OpenedPhoto | null> {
  const found = await readOurs(context, id)
  const photo = found && pagePhotos(found.data)[page]
  return photo?.trim().startsWith('data:') ? openPhoto(context.db, '', photo) : null
}

// --- Answers ---

export async function saveAnswer(
  { db, familyId }: Context,
  keys: readonly string[],
  /** Null takes the answer away. */
  choice: Choice | null,
): Promise<Answer<{ saved: true }>> {
  // Only the given answers are written, so two phones can go through the list at the same time. The
  // names of the fields go into the address of the request, and that can't be too long.
  for (let from = 0; from < keys.length; from += ANSWERS_AT_ONCE) {
    const some = keys.slice(from, from + ANSWERS_AT_ONCE)
    await db.setDocument(
      ANSWERS,
      familyId,
      { answers: choice ? Object.fromEntries(some.map((key) => [key, choice])) : {} },
      true,
      { fieldPaths: some.map((key) => `answers.\`${key}\``) },
    )
  }
  return ok({ saved: true })
}

// --- Correcting ---

const orNull = (recipe: SavedRecipe | CorrectedFields, fields: readonly string[]) =>
  Object.fromEntries(fields.map((field) => [field, (recipe as Record<string, unknown>)[field] ?? null]))

export async function fixRecipe(
  context: Context,
  request: { id: string; version: string; keys: readonly string[] },
): Promise<Answer<FixResult>> {
  const { db, familyId, uid, now = () => new Date() } = context
  const found = await readOurs(context, request.id)
  if (!found) return refuse(404, 'This recipe is gone.')
  const recipe = found.data
  if (found.updateTime !== request.version) return ok({ status: 'changed' })
  if (recipe.normalizationStatus === 'processing') {
    return refuse(409, `${recipe.title} is being formatted right now. Try again in a minute.`)
  }

  const { suspects } = checkRecipe(recipe, found.updateTime)
  const chosen = request.keys.map((key) => suspects.get(key))
  if (chosen.length === 0 || !chosen.every((suspect) => suspect !== undefined)) return ok({ status: 'changed' })

  const wasOwnVersion = isLayoutWrittenByPerson(recipe)
  const { changes, items, notInFormatted } = correctRecipe(recipe, chosen)
  const fields = Object.keys(changes)
  const corrected: SavedRecipe = { ...recipe, ...changes }
  // The formatted version somebody typed has to stay theirs, or the AI would write over it.
  if (wasOwnVersion && !isLayoutWrittenByPerson(corrected)) {
    return refuse(422, `${recipe.title} could not be changed here. Change it with Edit.`)
  }

  const fixedAt = now().toISOString()
  const id = `${recipe.id.slice(0, 80)}_${Date.parse(fixedAt).toString(36)}`
  const stored: StoredFix = {
    familyId, recipeId: recipe.id, title: recipe.title?.trim() || 'Untitled recipe', fixedAt, fixedBy: uid,
    items, notInFormatted,
    before: JSON.stringify(orNull(recipe, fields)),
    after: JSON.stringify(orNull(changes, fields)),
  }
  try {
    await db.updateDocumentIfUnchanged(
      'recipes',
      recipe.id,
      { ...changes, updatedAt: fixedAt },
      found.updateTime,
      [{ collection: FIXES, id, data: { ...stored } }],
    )
  } catch (err) {
    if (err instanceof FirestoreVersionConflictError) return ok({ status: 'changed' })
    throw err
  }
  if (recipe.familyId) {
    await updateIndexEntryNonFatal(db, familyId, recipe.id, { ...corrected, updatedAt: fixedAt }, fixedAt)
  }
  return ok({ status: 'fixed', fix: viewFix({ ...stored, id }) })
}

/** Puts the old values back, unless somebody has changed those parts of the recipe since. */
export async function undoFix(context: Context, id: string): Promise<Answer<{ undone: true }>> {
  const { db, familyId, now = () => new Date() } = context
  const fix = await db.getDocument<StoredFix>(FIXES, id)
  if (!fix || fix.familyId !== familyId || fix.undoneAt) return refuse(404, 'There is nothing to undo here.')
  const found = await readOurs(context, fix.recipeId)
  if (!found) return refuse(404, 'This recipe is gone.')

  const before = JSON.parse(fix.before) as Record<string, unknown>
  const fields = Object.keys(before).filter((field) => (CORRECTED_FIELDS as readonly string[]).includes(field))
  const isAsWeLeftIt = isSameData(orNull(found.data, fields), JSON.parse(fix.after))
  const changedSince = `${fix.title} was changed after this, so it can’t be undone here. Change it with Edit.`
  if (!isAsWeLeftIt) return refuse(409, changedSince)

  const undoneAt = now().toISOString()
  try {
    await db.updateDocumentIfUnchanged(
      'recipes',
      fix.recipeId,
      { ...Object.fromEntries(fields.map((field) => [field, before[field]])), updatedAt: undoneAt },
      found.updateTime,
      [{ collection: FIXES, id, data: { ...withoutId(fix), undoneAt } }],
    )
  } catch (err) {
    if (err instanceof FirestoreVersionConflictError) return refuse(409, changedSince)
    throw err
  }
  if (found.data.familyId) {
    const restored = { ...found.data, ...before, updatedAt: undoneAt } as SavedRecipe
    await updateIndexEntryNonFatal(db, familyId, fix.recipeId, restored, undoneAt)
  }
  return ok({ undone: true })
}

function withoutId(fix: StoredFix): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...fix }
  delete copy.id
  return copy
}

/** Firestore gives a record's fields back in another order, so the order doesn't count. */
export function isSameData(a: unknown, b: unknown): boolean {
  const sorted = (value: unknown): unknown => {
    if (Array.isArray(value)) return value.map(sorted)
    if (!value || typeof value !== 'object') return value
    return Object.fromEntries(
      Object.entries(value)
        .filter(([, entry]) => entry !== undefined)
        .sort(([x], [y]) => (x < y ? -1 : 1))
        .map(([key, entry]) => [key, sorted(entry)]),
    )
  }
  return JSON.stringify(sorted(a)) === JSON.stringify(sorted(b))
}
