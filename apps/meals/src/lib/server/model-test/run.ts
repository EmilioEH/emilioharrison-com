import type { GoogleGenAI } from '@google/genai'
import {
  createGeminiClient,
  extractScaledRecipeLines,
  generateStoreGroceryList,
  normalizeRecipeCore,
  type CookingLayout,
  type GeminiCallReport,
  type GroceryItem,
  type NormalizeRecipeInput,
  type RecipeDoc,
} from '@emilio/culinary'
import {
  SLOTS,
  type FailureKind,
  type ModelRole,
  type Problem,
  type RecipePick,
  type ShoppingRow,
  type Slot,
  type SlotView,
  type TestItemKind,
  type TestItemView,
  type TestView,
  type Vote,
} from '$lib/model-test/types'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { buildFormattingInput, clampCookingLayout } from '../normalize-recipe'
import { checkRecipe, factsFromRecipe, type RecipeFacts } from './checks'
import { KNOWN_RECIPES } from './known-recipes'
import { EXPECTED_USD, LIMIT_USD, TESTED_MODELS, costOf, mostItCanCost } from './models'
import { PASS_MARK_TEXT, judge, type ScoredRun, type ScoredVote } from './pass-mark'
import { PICK_COUNT, PICK_FIELDS, canBeTested, suggestRecipes } from './pick'

/**
 * A blind test of three Gemini models on the family's own recipes.
 *
 * It only reads recipes. Everything it writes goes into its own `model_tests` collection, which the
 * browser can't read, so the page can't peek at which model wrote what. There is one test, and it
 * stops for good at LIMIT_USD: the most a call could cost is set aside before Google is called.
 */
const COLLECTION = 'model_tests'
const TEST_ID = 'current'
/** Longer than the app waits, so a slow model shows how slow it is. */
const RUN_TIMEOUT_MS = 60_000
/** A phone that was closed halfway leaves its runs behind. After this they can be started again. */
const STALE_RUN_MS = 100_000
const MAX_TRIES = 2
const MAX_WRITE_ATTEMPTS = 12
const LIST_RECIPES = 3

interface StoredItem {
  key: string
  kind: TestItemKind
  title: string
  why: string
  /** Which model is behind A, B and C. Different for every item. Never sent before the end. */
  order: ModelRole[]
}

interface StoredRun {
  status: 'running' | 'done' | 'failed' | 'again'
  tries: number
  startedAt: string
}

interface StoredTest {
  familyId: string
  startedAt: string
  items: StoredItem[]
  runs: Record<string, StoredRun>
  votes: Record<string, Record<string, Vote>>
  spentUsd: number
}

interface StoredResult {
  seconds: number | null
  costUsd: number
  failure?: FailureKind
  problems: Problem[]
  layout?: CookingLayout
  rows?: ShoppingRow[]
}

interface ItemContent {
  original?: string
  input?: NormalizeRecipeInput
  facts?: Omit<RecipeFacts, 'order'>
  meals?: RecipeDoc[]
}

type Answer<T> = { status: 200; body: T } | { status: 400 | 403 | 404 | 409 | 503; body: { error: string } }

interface Context {
  db: FirebaseRestService
  familyId: string
  uid: string
  now?: () => Date
}

const runKey = (item: string, slot: Slot) => `${item}_${slot}`
const resultField = (slot: Slot) => `result_${slot}`
const refuse = (status: 400 | 403 | 404 | 409 | 503, error: string) => ({ status, body: { error } }) as const

const parse = <T>(value: unknown): T | null => {
  if (typeof value !== 'string') return null
  try {
    return JSON.parse(value) as T
  } catch {
    return null
  }
}

async function readTest(db: FirebaseRestService) {
  const found = await db.getDocumentWithVersion<{ json?: string }>(COLLECTION, TEST_ID)
  const test = parse<StoredTest>(found?.data.json)
  return found && test ? { test, version: found.updateTime } : null
}

/** Changes the test as it is now. When two answers arrive at once, the second reads it again. */
async function changeTest<T>(
  db: FirebaseRestService,
  change: (test: StoredTest) => { save: boolean; result: T },
): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const found = await readTest(db)
    if (!found) throw new Error('The AI test has not been started')
    const { save, result } = change(found.test)
    if (!save) return result
    try {
      const json = JSON.stringify(found.test)
      await db.updateDocumentIfUnchanged(COLLECTION, TEST_ID, { json }, found.version)
      return result
    } catch (err) {
      if (!(err instanceof FirestoreVersionConflictError) || attempt >= MAX_WRITE_ATTEMPTS) throw err
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 120))
    }
  }
}

function shuffled(random: () => number): ModelRole[] {
  const left: ModelRole[] = ['today', 'next', 'strong']
  const out: ModelRole[] = []
  while (left.length) out.push(...left.splice(Math.floor(random() * left.length), 1))
  return out
}

const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32

// --- Starting ---

async function suggest(db: FirebaseRestService, familyId: string): Promise<RecipePick[]> {
  const all = await db.runQuery<RecipeDoc>(
    'recipes',
    { field: 'familyId', op: 'EQUAL', value: familyId },
    { select: PICK_FIELDS },
  )
  return suggestRecipes(all)
}

function originalText(recipe: RecipeDoc, input: NormalizeRecipeInput): string {
  return input.sourceText ?? recipe.sourceText ?? ''
}

export async function startTest(
  { db, familyId, now = () => new Date() }: Context,
  picks: ReadonlyArray<{ id: string; why: string }>,
  random: () => number = secureRandom,
): Promise<Answer<{ started: true }>> {
  const existing = await readTest(db)
  if (existing) {
    return existing.test.familyId === familyId
      ? { status: 200, body: { started: true } }
      : refuse(403, 'This test belongs to another family.')
  }
  const ids = [...new Set(picks.map((pick) => pick.id))]
  if (ids.length !== PICK_COUNT || ids.length !== picks.length) {
    return refuse(400, `Pick ${PICK_COUNT} different recipes.`)
  }

  const recipes = await Promise.all(ids.map((id) => db.getDocument<RecipeDoc>('recipes', id)))
  const items: StoredItem[] = []
  const contents: Record<string, ItemContent> = {}
  const add = (item: Omit<StoredItem, 'order'>, content: ItemContent) => {
    items.push({ ...item, order: shuffled(random) })
    contents[item.key] = content
  }

  for (const [index, recipe] of recipes.entries()) {
    if (!recipe || recipe.familyId !== familyId) return refuse(404, 'One of the recipes is gone.')
    const { input } = buildFormattingInput(recipe)
    if (!input || !canBeTested(recipe)) {
      return refuse(400, `${recipe.title} is too long or has nothing written down. Pick another one.`)
    }
    const source = [input.sourceText, ...(input.ingredients ?? []).map((i) => i.original ?? ''), ...(input.steps ?? [])]
    const { ingredients, steps, isAnswerKey } = factsFromRecipe(recipe, '')
    add(
      { key: `r${index + 1}`, kind: 'recipe', title: recipe.title.trim(), why: picks[index].why },
      {
        original: originalText(recipe, input),
        input,
        facts: { ingredients, steps, isAnswerKey, source: source.filter(Boolean).join('\n') },
      },
    )
  }

  const meals = (recipes as RecipeDoc[]).slice(0, LIST_RECIPES).map((recipe) => ({
    id: recipe.id,
    title: recipe.title,
    ingredients: recipe.ingredients ?? [],
    ...(recipe.cookingLayout ? { cookingLayout: recipe.cookingLayout } : {}),
  }))
  add(
    {
      key: 'list',
      kind: 'list',
      title: 'Shopping list',
      why: `For ${meals.map((meal) => meal.title).join(', ')}`,
    },
    {
      original: meals
        .map((meal) => [meal.title, ...extractScaledRecipeLines(meal, 1).map((l) => `- ${l.text}`)].join('\n'))
        .join('\n\n'),
      meals,
    },
  )

  for (const known of KNOWN_RECIPES) {
    add({ key: known.key, kind: 'known', title: known.title, why: known.why }, {
      original: known.input.sourceText,
      input: known.input,
      facts: {
        ingredients: known.ingredients,
        steps: known.steps,
        source: known.input.sourceText ?? '',
        isAnswerKey: true,
      },
    })
  }

  await Promise.all(
    items.map((item) =>
      db.setDocument(COLLECTION, `item-${item.key}`, { familyId, content: JSON.stringify(contents[item.key]) }),
    ),
  )
  const test: StoredTest = {
    familyId,
    startedAt: now().toISOString(),
    items,
    runs: {},
    votes: {},
    spentUsd: 0,
  }
  await db.setDocument(COLLECTION, TEST_ID, { familyId, json: JSON.stringify(test) })
  return { status: 200, body: { started: true } }
}

// --- Running ---

const isGoogleError = (err: unknown) => Boolean(err && typeof err === 'object' && 'status' in err)

function failureOf(err: unknown, timedOut: boolean): FailureKind {
  if (timedOut) return 'slow'
  // Google's own errors carry a status, and their text can mention anything.
  if (isGoogleError(err)) return 'service'
  const message = err instanceof Error ? err.message : String(err ?? '')
  // Our own checks on the answer, and answers that aren't complete JSON.
  if (/normalization|JSON|empty grocery list|missing ingredients array/i.test(message)) return 'answer'
  return 'service'
}

const toRows = (items: GroceryItem[]): ShoppingRow[] =>
  items.map((item) => ({ aisle: item.aisle, name: item.displayName, amount: item.amountText }))

/** Rows the app had to add back itself, because the AI left the ingredient off the list. */
function leftOff(items: GroceryItem[], rawAnswer: string): Problem[] {
  let names: string[] = []
  try {
    const raw = JSON.parse(rawAnswer) as { ingredients?: Array<{ name?: string }> }
    names = (raw.ingredients ?? []).map((row) => String(row.name ?? '').toLowerCase())
  } catch {
    // An answer that had to be repaired still counts, row by row.
    return []
  }
  const known = names.join('\n')
  return items
    .filter((item) => !item.name.split(' ').some((word) => word.length > 2 && known.includes(word)))
    .map((item) => ({ kind: 'list-lost', text: item.displayName }))
}

export async function runOne(
  { db, familyId, now = () => new Date() }: Context,
  itemKey: string,
  slot: Slot,
  opts: { geminiApiKey: string; createGemini?: (key: string) => Promise<GoogleGenAI>; timeoutMs?: number },
): Promise<Answer<{ slot: SlotView }>> {
  if (!opts.geminiApiKey) return refuse(503, 'The AI is not set up on the server.')
  const found = await readTest(db)
  if (!found) return refuse(404, 'The test has not been started.')
  if (found.test.familyId !== familyId) return refuse(403, 'This test belongs to another family.')
  const item = found.test.items.find((entry) => entry.key === itemKey)
  if (!item) return refuse(404, 'That recipe is not in the test.')
  const stored = await db.getDocument<{ content?: string }>(COLLECTION, `item-${itemKey}`)
  const content = parse<ItemContent>(stored?.content)
  if (!content) return refuse(404, 'That recipe is not in the test.')

  const role = item.order[SLOTS.indexOf(slot)]
  const key = runKey(itemKey, slot)
  const reserved = mostItCanCost(
    role,
    JSON.stringify(content.input ?? '').length +
      (content.meals ? (content.original ?? '').length * 4 : 0),
  )

  const claim = await changeTest(db, (test) => {
    const run = test.runs[key]
    const isStale = run?.status === 'running' && now().getTime() - Date.parse(run.startedAt) >= STALE_RUN_MS
    if (run && run.status !== 'again' && !isStale) return { save: false, result: 'taken' as const }
    if ((run?.tries ?? 0) >= MAX_TRIES) {
      test.runs[key] = { ...run, status: 'failed' }
      return { save: true, result: 'taken' as const }
    }
    if (test.spentUsd + reserved > LIMIT_USD) {
      // Versions still being made have more set aside than they will cost, so wait for those first.
      const isAnyRunning = Object.values(test.runs).some(
        (other) => other.status === 'running' && now().getTime() - Date.parse(other.startedAt) < STALE_RUN_MS,
      )
      if (isAnyRunning) return { save: false, result: 'taken' as const }
      test.runs[key] = { status: 'failed', tries: run?.tries ?? 0, startedAt: now().toISOString() }
      return { save: true, result: 'taken' as const }
    }
    test.spentUsd += reserved
    test.runs[key] = { status: 'running', tries: (run?.tries ?? 0) + 1, startedAt: now().toISOString() }
    return { save: true, result: 'mine' as const }
  })
  if (claim === 'taken') {
    return { status: 200, body: { slot: await readSlot(db, itemKey, slot) } }
  }

  const calls: GeminiCallReport[] = []
  const settings = TESTED_MODELS[role].settings
  const timeoutMs = opts.timeoutMs ?? RUN_TIMEOUT_MS
  const started = Date.now()
  let result: StoredResult
  let isBillKnown = true
  try {
    const gemini = await (opts.createGemini ?? createGeminiClient)(opts.geminiApiKey)
    const shared = { timeoutMs, settings, onCall: (call: GeminiCallReport) => void calls.push(call) }
    if (content.meals) {
      const items = await generateStoreGroceryList(
        gemini,
        content.meals.map((recipe) => ({ recipe, servingsMultiplier: 1, isCooked: false })),
        { ...shared, householdStaples: [], planSignature: 'ai-test' },
      )
      result = {
        seconds: null,
        costUsd: 0,
        rows: toRows(items),
        problems: leftOff(items, calls.at(-1)?.text ?? ''),
      }
    } else {
      const { cookingLayout } = await normalizeRecipeCore(gemini, content.input!, shared)
      const layout = clampCookingLayout(cookingLayout)
      const order = KNOWN_RECIPES.find((known) => known.key === itemKey)?.order
      result = {
        seconds: null,
        costUsd: 0,
        layout,
        problems: checkRecipe(layout, { ...content.facts!, ...(order ? { order } : {}) }, calls.at(-1)?.text),
      }
    }
  } catch (err) {
    console.error(`[ai-test] ${settings.model} failed on ${itemKey}:`, err)
    const failure = failureOf(err, Date.now() - started >= timeoutMs)
    result = { seconds: null, costUsd: 0, failure, problems: [] }
    // Google doesn't charge for an error it sends back. A call that never came back may still be
    // billed, so its share of the limit stays used up.
    isBillKnown = failure === 'answer' || isGoogleError(err)
  }
  result.seconds = Math.round((Date.now() - started) / 100) / 10
  result.costUsd = costOf(role, calls)

  await db.updateDocument(COLLECTION, `item-${itemKey}`, { [resultField(slot)]: JSON.stringify(result) })
  await changeTest(db, (test) => {
    const run = test.runs[key]
    if (isBillKnown) test.spentUsd += result.costUsd - reserved
    const canRetry = result.failure === 'service' && run.tries < MAX_TRIES
    test.runs[key] = { ...run, status: result.failure ? (canRetry ? 'again' : 'failed') : 'done' }
    return { save: true, result: null }
  })
  return { status: 200, body: { slot: await readSlot(db, itemKey, slot) } }
}

// --- Showing ---

function toSlotView(run: StoredRun | undefined, result: StoredResult | null, now: number): SlotView {
  if (!run || run.status === 'again') return { status: 'waiting' }
  if (run.status === 'running') {
    return { status: now - Date.parse(run.startedAt) >= STALE_RUN_MS ? 'waiting' : 'running' }
  }
  if (run.status === 'failed' || !result) return { status: 'failed' }
  return {
    status: 'done',
    ...(result.layout ? { layout: result.layout } : {}),
    ...(result.rows ? { rows: result.rows } : {}),
  }
}

async function readSlot(db: FirebaseRestService, itemKey: string, slot: Slot): Promise<SlotView> {
  const [found, stored] = await Promise.all([
    readTest(db),
    db.getDocument<Record<string, unknown>>(COLLECTION, `item-${itemKey}`),
  ])
  return toSlotView(
    found?.test.runs[runKey(itemKey, slot)],
    parse<StoredResult>(stored?.[resultField(slot)]),
    Date.now(),
  )
}

const isJudged = (item: { kind: TestItemKind }) => item.kind !== 'known'

export async function viewTest({ db, familyId, uid, now = () => new Date() }: Context): Promise<Answer<TestView>> {
  const shared = {
    limitCents: LIMIT_USD * 100,
    expectedCents: Math.round(EXPECTED_USD * 100),
    passMark: PASS_MARK_TEXT,
  }
  const found = await readTest(db)
  if (!found) {
    const picks = await suggest(db, familyId)
    return { status: 200, body: { ...shared, phase: 'setup', picks, items: [] } }
  }
  const { test } = found
  if (test.familyId !== familyId) return refuse(403, 'This test belongs to another family.')

  const stored = await Promise.all(
    test.items.map((item) => db.getDocument<Record<string, unknown>>(COLLECTION, `item-${item.key}`)),
  )
  const mine = test.votes[uid] ?? {}
  const results = test.items.map((_, index) =>
    SLOTS.map((slot) => parse<StoredResult>(stored[index]?.[resultField(slot)])),
  )
  const items = test.items.map((item, index): TestItemView => {
    const content = parse<ItemContent>(stored[index]?.content)
    const slots = Object.fromEntries(
      SLOTS.map((slot, s) => {
        const view = toSlotView(test.runs[runKey(item.key, slot)], results[index][s], now().getTime())
        // Nobody judges the two made-up recipes, so there is no need to send them.
        return [slot, isJudged(item) ? view : { status: view.status }]
      }),
    ) as Record<Slot, SlotView>
    return {
      key: item.key,
      kind: item.kind,
      title: item.title,
      why: item.why,
      ...(content?.original ? { original: content.original } : {}),
      slots,
      ...(mine[item.key] ? { vote: mine[item.key] } : {}),
    }
  })

  const isFinished = items.every((item) =>
    SLOTS.every((slot) => ['done', 'failed'].includes(item.slots[slot].status)),
  )
  const hasAnswered = items.filter(isJudged).every((item) => item.vote)
  const view: TestView = { ...shared, phase: 'started', picks: [], items }
  if (!isFinished || !hasAnswered) return { status: 200, body: view }

  const runs = test.items.flatMap((item, index): ScoredRun[] =>
    SLOTS.map((_, s) => {
      const result = results[index][s]
      return {
        role: item.order[s],
        itemKey: item.key,
        kind: item.kind,
        seconds: result?.seconds ?? null,
        costUsd: result?.costUsd ?? 0,
        // A run that was cut off twice, or stopped by the limit, never wrote a result.
        ...(result?.failure || !result ? { failure: result?.failure ?? ('service' as const) } : {}),
        problems: result?.problems ?? [],
      }
    }),
  )
  const votes = Object.values(test.votes).flatMap((person) =>
    test.items.flatMap((item): ScoredVote[] => {
      const vote = person[item.key]
      if (!vote) return []
      const roleOf = (slot: Slot) => item.order[SLOTS.indexOf(slot)]
      return [
        {
          itemKey: item.key,
          best: vote.best === 'same' ? 'same' : roleOf(vote.best),
          no: vote.no.map(roleOf),
        },
      ]
    }),
  )
  const verdict = judge(runs, votes)
  return {
    status: 200,
    body: {
      ...view,
      results: {
        ...verdict,
        spentCents: Math.round(runs.reduce((sum, run) => sum + run.costUsd, 0) * 1000) / 10,
        items: test.items.map((item, index) => ({
          key: item.key,
          slots: Object.fromEntries(
            SLOTS.map((slot, s) => {
              const run = runs[index * SLOTS.length + s]
              return [
                slot,
                {
                  role: run.role,
                  seconds: run.seconds,
                  cents: Math.round(run.costUsd * 1000) / 10,
                  ...(run.failure ? { failure: run.failure } : {}),
                  problems: run.problems,
                },
              ]
            }),
          ) as NonNullable<TestView['results']>['items'][number]['slots'],
        })),
      },
    },
  }
}

// --- Answering ---

export function readVote(value: unknown): Vote | null {
  if (!value || typeof value !== 'object') return null
  const { best, no } = value as { best?: unknown; no?: unknown }
  const isSlot = (entry: unknown): entry is Slot => SLOTS.includes(entry as Slot)
  if (best !== 'same' && !isSlot(best)) return null
  if (!Array.isArray(no) || !no.every(isSlot)) return null
  return { best, no: SLOTS.filter((slot) => no.includes(slot)) }
}

export async function saveVote(
  { db, familyId, uid }: Context,
  itemKey: string,
  vote: Vote,
): Promise<Answer<{ saved: true }>> {
  const found = await readTest(db)
  if (!found) return refuse(404, 'The test has not been started.')
  if (found.test.familyId !== familyId) return refuse(403, 'This test belongs to another family.')

  const judged = found.test.items.filter(isJudged)
  if (!judged.some((item) => item.key === itemKey)) return refuse(404, 'That recipe is not in the test.')
  const isSaved = await changeTest(db, (test) => {
    const mine = (test.votes[uid] ??= {})
    // Once the names are out, an answer isn't blind any more.
    const hasSeenNames = judged.every((item) => mine[item.key])
    if (hasSeenNames) return { save: false, result: false }
    mine[itemKey] = vote
    return { save: true, result: true }
  })
  return isSaved
    ? { status: 200, body: { saved: true } }
    : refuse(409, 'You have finished the test, so your answers are fixed.')
}
