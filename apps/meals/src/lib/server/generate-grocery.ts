import type { GoogleGenAI } from '@google/genai'
import {
  DEFAULT_PANTRY_STAPLES,
  computeGroceryPlanSignature,
  createGeminiClient,
  generateStoreGroceryList,
  isGroceryListFreshForPlan,
  mergeGroceryItemsByKey,
  type GroceryItem,
  type GroceryListDoc,
  type HouseholdDoc,
  type RecipeDoc,
  type WeeklyPlanDoc,
} from '@emilio/culinary'
import type { FirebaseRestService } from './firebase-rest'

export const GROCERY_GENERATE_TIMEOUT_MS = 25_000
const SAFE_WEEK_ID_RE = /^\d{4}-\d{2}-\d{2}$/
const MAX_GROCERY_ITEMS = 500
const MAX_ERROR_MESSAGE_CHARS = 240

export type GenerateGroceryResult =
  | {
      status: 200
      body: {
        status: 'complete' | 'fresh'
        weekStartDate: string
        planSignature: string
        itemCount: number
      }
    }
  | {
      status: 400 | 502 | 503 | 504
      body: {
        error: string
      }
    }

function isValidCalendarWeekId(value: string): boolean {
  if (!SAFE_WEEK_ID_RE.test(value)) return false
  const [y, m, d] = value.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d))
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  )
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
    return 'Organizing the grocery list took too long. Please tap Refresh list to try again.'
  }
  const raw = err instanceof Error ? err.message.trim() : ''
  if (!raw) {
    return 'Could not organize your grocery list right now. Please tap Refresh list.'
  }
  if (/empty grocery list|missing ingredients/i.test(raw)) {
    return 'Could not build the store list from your recipes. Please tap Refresh list to try again.'
  }
  if (/JSON/i.test(raw)) {
    return 'The AI sent an incomplete grocery list. Please tap Refresh list to try again.'
  }
  const clean = raw.replace(/\s+/g, ' ').slice(0, MAX_ERROR_MESSAGE_CHARS)
  return `Could not organize your grocery list: ${clean}`
}

function clampItemsMap(itemsByKey: Record<string, GroceryItem>): Record<string, GroceryItem> {
  const entries = Object.entries(itemsByKey)
  if (entries.length <= MAX_GROCERY_ITEMS) return itemsByKey

  // Always retain manual items first, then derived items up to Firestore's 500-key rules cap.
  const manuals = entries.filter(([key, item]) => key.startsWith('manual:') || item.isManual)
  const derived = entries.filter(([key, item]) => !key.startsWith('manual:') && !item.isManual)
  return Object.fromEntries([...manuals, ...derived].slice(0, MAX_GROCERY_ITEMS))
}

/**
 * Generates (or refreshes) a household's weekly grocery list in real grocery-store purchasable
 * units using Gemini, while preserving manual items, check-offs, and Quick Pantry Sweep decisions
 * and staying strictly within the 3 top-level keys allowed by Firestore security rules
 * (`weekStartDate`, `updatedAt`, `itemsByKey`).
 */
export async function generateGroceryForHousehold(params: {
  db: FirebaseRestService
  familyId: string
  weekStartDate: string
  geminiApiKey?: string
  force?: boolean
  createGemini?: (apiKey: string) => Promise<GoogleGenAI>
  generateCore?: typeof generateStoreGroceryList
  timeoutMs?: number
  now?: () => Date
}): Promise<GenerateGroceryResult> {
  const { db, familyId, weekStartDate, force = false } = params
  const timeoutMs = params.timeoutMs ?? GROCERY_GENERATE_TIMEOUT_MS
  const nowFn = params.now ?? (() => new Date())

  if (!isValidCalendarWeekId(weekStartDate)) {
    return { status: 400, body: { error: 'Invalid week start date. Expected YYYY-MM-DD.' } }
  }

  const [weeklyPlan, existingList, familyDoc] = await Promise.all([
    db.getDocument<WeeklyPlanDoc>(`families/${familyId}/weeklyPlans`, weekStartDate),
    db.getDocument<GroceryListDoc>(`families/${familyId}/groceryLists`, weekStartDate),
    db.getDocument<HouseholdDoc>('families', familyId),
  ])

  const meals = Array.isArray(weeklyPlan?.meals) ? weeklyPlan.meals : []
  const uniqueUncookedIds = Array.from(
    new Set(meals.filter((meal) => !meal.isCooked && meal.recipeId).map((meal) => meal.recipeId)),
  )

  const fetchedRecipes = await Promise.all(
    uniqueUncookedIds.map((id) => db.getDocument<RecipeDoc>('recipes', id)),
  )
  const recipesById: Record<string, RecipeDoc> = {}
  for (const doc of fetchedRecipes) {
    if (doc && doc.familyId === familyId) {
      recipesById[doc.id] = doc
    }
  }

  const planSignature = computeGroceryPlanSignature(meals, recipesById)

  if (!force && isGroceryListFreshForPlan(existingList?.itemsByKey, planSignature)) {
    return {
      status: 200,
      body: {
        status: 'fresh',
        weekStartDate,
        planSignature,
        itemCount: Object.keys(existingList?.itemsByKey ?? {}).length,
      },
    }
  }

  if (planSignature === 'empty') {
    const { nextItemsByKey, changedKeys, removedKeys } = mergeGroceryItemsByKey(
      existingList?.itemsByKey,
      [],
    )
    if (changedKeys.length > 0 || removedKeys.length > 0) {
      const clamped = clampItemsMap(nextItemsByKey)
      await db.setDocument(
        `families/${familyId}/groceryLists`,
        weekStartDate,
        {
          weekStartDate,
          updatedAt: nowFn().toISOString(),
          itemsByKey: clamped,
        },
        false,
      )
    }
    return {
      status: 200,
      body: {
        status: 'complete',
        weekStartDate,
        planSignature,
        itemCount: Object.keys(nextItemsByKey).length,
      },
    }
  }

  const apiKey = params.geminiApiKey?.trim() ?? ''
  if (!apiKey) {
    return {
      status: 503,
      body: { error: 'Smart grocery list is not configured on the server yet.' },
    }
  }

  const householdStaples =
    Array.isArray(familyDoc?.pantryStaples) && familyDoc.pantryStaples.length > 0
      ? familyDoc.pantryStaples
      : DEFAULT_PANTRY_STAPLES

  const planMeals: Array<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }> = []
  for (const meal of meals) {
    const recipe = recipesById[meal.recipeId]
    if (!recipe) continue
    planMeals.push({
      recipe,
      servingsMultiplier: meal.servingsMultiplier,
      isCooked: meal.isCooked,
    })
  }

  try {
    const gemini = await (params.createGemini ?? createGeminiClient)(apiKey)
    const derivedItems = await (params.generateCore ?? generateStoreGroceryList)(gemini, planMeals, {
      householdStaples,
      planSignature,
      timeoutMs,
    })

    // Re-read the grocery list immediately before merging so any check-off or manual item
    // saved while Gemini was running is preserved cleanly.
    const latestList =
      (await db.getDocument<GroceryListDoc>(`families/${familyId}/groceryLists`, weekStartDate)) ??
      existingList

    const { nextItemsByKey } = mergeGroceryItemsByKey(latestList?.itemsByKey, derivedItems)
    const clamped = clampItemsMap(nextItemsByKey)

    await db.setDocument(
      `families/${familyId}/groceryLists`,
      weekStartDate,
      {
        weekStartDate,
        updatedAt: nowFn().toISOString(),
        itemsByKey: clamped,
      },
      false,
    )

    return {
      status: 200,
      body: {
        status: 'complete',
        weekStartDate,
        planSignature,
        itemCount: Object.keys(clamped).length,
      },
    }
  } catch (err) {
    console.error(`[generate-grocery] Failed for ${familyId}/${weekStartDate}:`, err)
    const timedOut = isTimeoutError(err)
    return {
      status: timedOut ? 504 : 502,
      body: { error: toUserErrorMessage(err) },
    }
  }
}
