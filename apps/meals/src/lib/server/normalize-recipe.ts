import type { GoogleGenAI } from '@google/genai'
import {
  aboutRecipe,
  buildRecipeIndexEntry,
  createGeminiClient,
  formatRecipeCore,
  ingredientText,
  isLayoutWrittenByPerson,
  knownMinutes,
  recipeContentFingerprint,
  type CookingLayout,
  type NormalizeRecipeInput,
  type RecipeDoc,
} from '@emilio/culinary'
import { buildLegacySourceText } from '$lib/recipes/recipe-view-model'
import { FirestoreVersionConflictError, type FirebaseRestService } from './firebase-rest'

/** Two questions, and each can be sent back once. Has to end before another try may start. */
export const NORMALIZE_TIMEOUT_MS = 75_000
export const STALE_CLAIM_MS = 90_000

const SAFE_RECIPE_ID_RE = /^[A-Za-z0-9_-]{1,128}$/
const MAX_METADATA_ITEMS = 50
const MAX_METADATA_JOINED_CHARS = 3000
const MAX_SOURCE_TEXT_CHARS = 100_000
const MAX_ERROR_MESSAGE_CHARS = 280
const MAX_FINISH_ATTEMPTS = 4

export type NormalizeRecipeResult =
  | {
      status: 200
      body: {
        recipe: RecipeDoc
        status: 'complete'
        alreadyNormalized?: boolean
      }
    }
  | {
      status: 202
      body: {
        status: 'processing'
      }
    }
  | {
      status: 400 | 403 | 404 | 502 | 503 | 504
      body: {
        error: string
      }
    }

function capStringList(
  values: readonly string[],
  maxItems: number,
  maxJoinedChars: number,
): string[] {
  const out: string[] = []
  let joinedLength = 0
  for (const raw of values) {
    if (out.length >= maxItems) break
    const value = typeof raw === 'string' ? raw.trim() : String(raw ?? '').trim()
    if (!value) continue
    const addedLength = out.length === 0 ? value.length : 1 + value.length
    if (joinedLength + addedLength > maxJoinedChars) {
      if (out.length === 0 && maxJoinedChars > 0) {
        out.push(value.slice(0, maxJoinedChars))
      }
      break
    }
    out.push(value)
    joinedLength += addedLength
  }
  return out
}

function clampMinutes(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined
  return Math.min(Math.round(value), 10_080)
}

function clampServings(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return undefined
  return Math.min(Math.round(value * 4) / 4, 500)
}

export function clampCookingLayout(layout: CookingLayout): CookingLayout {
  const activeMinutes = clampMinutes(layout.activeMinutes)
  const totalMinutes = clampMinutes(layout.totalMinutes)
  const servings = clampServings(layout.servings)

  return {
    ...(activeMinutes !== undefined ? { activeMinutes } : {}),
    ...(totalMinutes !== undefined ? { totalMinutes } : {}),
    ...(servings !== undefined ? { servings } : {}),
    equipment: capStringList(layout.equipment ?? [], MAX_METADATA_ITEMS, MAX_METADATA_JOINED_CHARS),
    tags: capStringList(layout.tags ?? [], MAX_METADATA_ITEMS, MAX_METADATA_JOINED_CHARS),
    allergens: capStringList(layout.allergens ?? [], MAX_METADATA_ITEMS, MAX_METADATA_JOINED_CHARS),
    ingredientGroups: (layout.ingredientGroups ?? []).slice(0, 30),
    stepPhases: (layout.stepPhases ?? []).slice(0, 30),
  }
}

function hasCompleteCookingLayout(recipe: RecipeDoc): boolean {
  const layout = recipe.cookingLayout
  return Boolean(
    layout &&
      Array.isArray(layout.ingredientGroups) &&
      layout.ingredientGroups.length > 0 &&
      Array.isArray(layout.stepPhases) &&
      layout.stepPhases.length > 0,
  )
}

function sanitizeIngredients(
  raw: unknown,
): Array<{ name: string; amount?: string; original?: string }> {
  if (!Array.isArray(raw)) return []
  const out: Array<{ name: string; amount?: string; original?: string }> = []
  for (const item of raw) {
    if (typeof item === 'string') {
      const name = item.trim()
      if (name) out.push({ name })
      continue
    }
    if (!item || typeof item !== 'object') continue
    const record = item as Partial<Record<'name' | 'amount' | 'original' | 'prep', unknown>>
    const name = typeof record.name === 'string' ? record.name.trim() : ''
    const amount = typeof record.amount === 'string' ? record.amount.trim() : ''
    const [line, prep] = [record.original, record.prep].map((value) => (typeof value === 'string' ? value : ''))
    const original = line || prep ? ingredientText({ name, amount, original: line, prep }) : ''
    if (!name && !original) continue
    out.push({
      name: name || original,
      ...(amount ? { amount } : {}),
      ...(original ? { original } : {}),
    })
  }
  return out
}

function sanitizeSteps(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry) => (typeof entry === 'string' ? entry.trim() : ''))
    .filter(Boolean)
}

/**
 * What the AI gets to read for a recipe. `sourceText` is the original to keep on the recipe;
 * `input` is null when there is nothing written to format.
 */
export function buildFormattingInput(recipe: RecipeDoc): {
  input: (NormalizeRecipeInput & { knownMinutes?: number }) | null
  sourceText: string
  hasExistingSourceText: boolean
} {
  const existingSourceText = typeof recipe.sourceText === 'string' ? recipe.sourceText.trim() : ''
  const hasExistingSourceText = existingSourceText.length > 0
  const ingredients = sanitizeIngredients(recipe.ingredients)
  const steps = sanitizeSteps(recipe.steps)
  const sourceText = hasExistingSourceText
    ? existingSourceText.slice(0, MAX_SOURCE_TEXT_CHARS)
    : buildLegacySourceText(recipe).trim().slice(0, MAX_SOURCE_TEXT_CHARS)

  // Once a person has written their own version, the original text is out of date. Showing the AI
  // both would make it guess which one is right.
  const aiSourceText = isLayoutWrittenByPerson(recipe)
    ? buildLegacySourceText(recipe).trim().slice(0, MAX_SOURCE_TEXT_CHARS)
    : sourceText

  const hasRecipeBody = hasExistingSourceText || ingredients.length > 0 || steps.length > 0
  const minutes = knownMinutes(recipe)
  const input: (NormalizeRecipeInput & { knownMinutes?: number }) | null = hasRecipeBody
    ? {
        ...(recipe.title?.trim() ? { title: recipe.title.trim() } : {}),
        ...(aiSourceText ? { sourceText: aiSourceText } : {}),
        ...(ingredients.length > 0 ? { ingredients } : {}),
        ...(steps.length > 0 ? { steps } : {}),
        ...(typeof recipe.servings === 'number' && Number.isFinite(recipe.servings)
          ? { servings: recipe.servings }
          : {}),
        ...(minutes !== undefined ? { knownMinutes: minutes } : {}),
      }
    : null
  return { input, sourceText, hasExistingSourceText }
}

function isTimeoutError(err: unknown): boolean {
  if (err && typeof err === 'object' && 'name' in err && err.name === 'AbortError') {
    return true
  }
  const message = err instanceof Error ? err.message : String(err ?? '')
  return /timed?\s*out|aborted/i.test(message)
}

function toUserErrorMessage(err: unknown): string {
  if (isTimeoutError(err)) {
    return 'Formatting took too long. Please tap Retry to try again.'
  }
  const raw = err instanceof Error ? err.message.trim() : ''
  if (!raw) {
    return 'Could not format this recipe right now. Please tap Retry.'
  }
  if (/^Format answer/i.test(raw)) {
    return 'The AI could not organize this recipe cleanly. Please tap Retry.'
  }
  if (/JSON/i.test(raw)) {
    return 'The AI sent an incomplete response. Please tap Retry.'
  }
  const clean = raw.replace(/\s+/g, ' ').slice(0, MAX_ERROR_MESSAGE_CHARS)
  return `Could not format this recipe: ${clean}`
}

export async function updateIndexEntryNonFatal(
  db: FirebaseRestService,
  familyId: string,
  recipeId: string,
  recipeSnapshot: RecipeDoc,
  lastSyncedAt: string,
): Promise<void> {
  try {
    const indexEntry = buildRecipeIndexEntry(recipeSnapshot)
    await db.updateDocument(
      `families/${familyId}/meta`,
      'recipeIndex',
      {
        lastSyncedAt,
        recipes: { [recipeId]: indexEntry },
      },
      {
        fieldPaths: ['lastSyncedAt', `recipes.\`${recipeId}\``],
        currentDocumentExists: true,
      },
    )
  } catch (err) {
    console.warn(`[normalize-recipe] Non-fatal recipeIndex update skipped for ${recipeId}:`, err)
  }
}

/**
 * Saves the end of a formatting job onto the recipe as it is *now*. People keep editing while the
 * AI works (up to 25 seconds), so this re-reads the recipe and lets `decide` choose what to save.
 * If someone saves in the split second between that read and our write, it reads again.
 */
async function finishNormalization(
  db: FirebaseRestService,
  familyId: string,
  recipeId: string,
  finishedAt: string,
  decide: (latest: RecipeDoc) => Partial<RecipeDoc>,
): Promise<RecipeDoc> {
  for (let attempt = 1; ; attempt++) {
    const found = await db.getDocumentWithVersion<RecipeDoc>('recipes', recipeId)
    if (!found) throw new Error('Recipe was removed while it was being formatted')

    const patch = decide(found.data)
    try {
      await db.updateDocumentIfUnchanged(
        'recipes',
        recipeId,
        { normalizationError: null, ...patch, normalizationClaimedAt: null },
        found.updateTime,
      )
    } catch (err) {
      if (err instanceof FirestoreVersionConflictError && attempt < MAX_FINISH_ATTEMPTS) continue
      throw err
    }

    const saved: RecipeDoc = { ...found.data }
    delete saved.normalizationClaimedAt
    delete saved.normalizationError
    Object.assign(saved, patch)
    await updateIndexEntryNonFatal(db, familyId, recipeId, saved, finishedAt)
    return saved
  }
}

export function isStaleNormalizationClaim(
  claimedAt: string | undefined,
  nowMs = Date.now(),
  staleMs = STALE_CLAIM_MS,
): boolean {
  if (!claimedAt || typeof claimedAt !== 'string') return true
  const parsed = Date.parse(claimedAt)
  if (!Number.isFinite(parsed)) return true
  return nowMs - parsed >= staleMs
}

export async function normalizeRecipeForHousehold(params: {
  db: FirebaseRestService
  familyId: string
  recipeId: string
  geminiApiKey?: string
  force?: boolean
  createGemini?: (apiKey: string) => Promise<GoogleGenAI>
  normalizeCore?: typeof formatRecipeCore
  timeoutMs?: number
  now?: () => Date
}): Promise<NormalizeRecipeResult> {
  const { db, familyId, recipeId, force = false } = params
  const timeoutMs = params.timeoutMs ?? NORMALIZE_TIMEOUT_MS
  const nowFn = params.now ?? (() => new Date())
  const nowDate = nowFn()
  const nowMs = nowDate.getTime()
  const nowIso = nowDate.toISOString()

  if (!SAFE_RECIPE_ID_RE.test(recipeId)) {
    return { status: 400, body: { error: 'Invalid recipe ID.' } }
  }

  const recipe = await db.getDocument<RecipeDoc>('recipes', recipeId)
  if (!recipe) {
    return { status: 404, body: { error: 'Recipe not found.' } }
  }

  if (recipe.familyId !== familyId) {
    return { status: 403, body: { error: 'You do not have access to this recipe.' } }
  }

  if (!force && recipe.normalizationStatus === 'complete' && hasCompleteCookingLayout(recipe)) {
    return {
      status: 200,
      body: { recipe, status: 'complete', alreadyNormalized: true },
    }
  }

  if (
    recipe.normalizationStatus === 'processing' &&
    !isStaleNormalizationClaim(recipe.normalizationClaimedAt, nowMs)
  ) {
    return { status: 202, body: { status: 'processing' } }
  }

  const { input, sourceText, hasExistingSourceText } = buildFormattingInput(recipe)
  if (!input) {
    const message =
      'This recipe has no written ingredients or steps to format yet. Tap Edit to add them.'
    await db
      .updateDocument(
        'recipes',
        recipeId,
        {
          normalizationStatus: 'error',
          normalizationError: message,
          normalizationClaimedAt: null,
        },
        { deleteNulls: true },
      )
      .catch(() => {})
    await updateIndexEntryNonFatal(
      db,
      familyId,
      recipeId,
      { ...recipe, normalizationStatus: 'error', normalizationError: message },
      nowIso,
    )
    return { status: 400, body: { error: message } }
  }

  const apiKey = params.geminiApiKey?.trim() ?? ''
  if (!apiKey) {
    const message = 'Recipe formatting is not configured on the server yet.'
    await db
      .updateDocument(
        'recipes',
        recipeId,
        {
          normalizationStatus: 'error',
          normalizationError: message,
          normalizationClaimedAt: null,
        },
        { deleteNulls: true },
      )
      .catch(() => {})
    await updateIndexEntryNonFatal(
      db,
      familyId,
      recipeId,
      { ...recipe, normalizationStatus: 'error', normalizationError: message },
      nowIso,
    )
    return { status: 503, body: { error: message } }
  }

  const claimPatch: Record<string, unknown> = {
    normalizationStatus: 'processing',
    normalizationClaimedAt: nowIso,
    normalizationError: null,
    ...(!hasExistingSourceText && sourceText ? { sourceText } : {}),
  }
  await db.updateDocument('recipes', recipeId, claimPatch, { deleteNulls: true })

  const contentBefore = recipeContentFingerprint(recipe)
  const wasEditedMeanwhile = (latest: RecipeDoc) =>
    recipeContentFingerprint(latest) !== contentBefore

  try {
    const gemini = await (params.createGemini ?? createGeminiClient)(apiKey)
    const result = await (params.normalizeCore ?? formatRecipeCore)(
      gemini,
      input,
      { timeoutMs },
    )

    const cookingLayout = clampCookingLayout(result.cookingLayout)
    const normalizedAt = nowFn().toISOString()

    const saved = await finishNormalization(db, familyId, recipeId, normalizedAt, (latest) => {
      // The person's version wins. It is already complete, so nothing is left to format.
      if (wasEditedMeanwhile(latest)) return { normalizationStatus: 'idle' }

      // Non-destructive backfills: fill missing top-level metadata only.
      const backfills: Partial<RecipeDoc> = {}
      if (
        (!Array.isArray(latest.equipment) || latest.equipment.length === 0) &&
        cookingLayout.equipment.length > 0
      ) {
        backfills.equipment = cookingLayout.equipment
      }
      if (
        (typeof latest.prepTime !== 'number' || !Number.isFinite(latest.prepTime)) &&
        cookingLayout.activeMinutes !== undefined
      ) {
        backfills.prepTime = cookingLayout.activeMinutes
      }
      if (
        (typeof latest.cookTime !== 'number' || !Number.isFinite(latest.cookTime)) &&
        cookingLayout.totalMinutes !== undefined &&
        // "About 3 hours" is not something the recipe says.
        !aboutRecipe(cookingLayout).isTotalWorkedOut
      ) {
        backfills.cookTime =
          cookingLayout.activeMinutes !== undefined
            ? Math.max(0, cookingLayout.totalMinutes - cookingLayout.activeMinutes)
            : cookingLayout.totalMinutes
      }
      return { cookingLayout, normalizationStatus: 'complete', normalizedAt, ...backfills }
    })

    return {
      status: 200,
      body: { recipe: saved, status: 'complete' },
    }
  } catch (err) {
    console.error(`[normalize-recipe] Failed to normalize recipe ${recipeId}:`, err)
    const timedOut = isTimeoutError(err)
    const userMessage = toUserErrorMessage(err)
    const failedAt = nowFn().toISOString()

    await finishNormalization(db, familyId, recipeId, failedAt, (latest) =>
      wasEditedMeanwhile(latest)
        ? { normalizationStatus: 'idle' }
        : { normalizationStatus: 'error', normalizationError: userMessage },
    ).catch((writeErr) => {
      console.error(`[normalize-recipe] Failed to persist error state for ${recipeId}:`, writeErr)
    })

    return {
      status: timedOut ? 504 : 502,
      body: { error: userMessage },
    }
  }
}
