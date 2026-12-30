import {
  consolidateGroceryList,
  extractScaledRecipeLines,
  mergeGroceryItemsByKey,
  type GroceryItem,
  type PlannedMeal,
  type RecipeDoc,
} from '@emilio/culinary'
import { getMealsBackend, type GroceryPatch, type MealsBackend } from '$lib/firebase/client'

export interface BuiltGroceryPatch extends GroceryPatch {
  nextItemsByKey: Record<string, GroceryItem>
  changedKeys: string[]
  removedKeys: string[]
  hasChanges: boolean
}

export interface GroceryAisleGroup {
  aisle: string
  items: GroceryItem[]
}

const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

/**
 * Builds an atomic Firestore patch (`GroceryPatch`) from the active week's planned meals
 * and loaded recipes. Only changed keys are placed in `set` and only removed derived keys
 * are placed in `remove`, leaving untouched `itemsByKey.<other>` sibling keys completely
 * out of the update payload so concurrent store check-offs are never clobbered.
 */
export function buildGroceryPatch(
  previousItemsByKey: Record<string, GroceryItem> | undefined,
  meals: readonly PlannedMeal[],
  recipesById: Record<string, RecipeDoc>,
  householdStaples: readonly string[],
): BuiltGroceryPatch {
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

  const derived = consolidateGroceryList(planMeals, { householdStaples })
  const { nextItemsByKey, changedKeys, removedKeys } = mergeGroceryItemsByKey(
    previousItemsByKey,
    derived,
  )

  const set: Record<string, GroceryItem> = {}
  for (const key of changedKeys) {
    set[key] = nextItemsByKey[key]
  }

  const hasChanges = changedKeys.length > 0 || removedKeys.length > 0

  return {
    ...(changedKeys.length > 0 ? { set } : {}),
    ...(removedKeys.length > 0 ? { remove: removedKeys } : {}),
    nextItemsByKey,
    changedKeys,
    removedKeys,
    hasChanges,
  }
}

/**
 * Fetches the full `RecipeDoc` documents for every uncooked meal in the given lineup
 * (typically 3–7 documents). Propagates fetch errors so callers never delete derived items
 * due to a transient read failure.
 */
export async function fetchPlannedRecipes(
  meals: readonly PlannedMeal[],
  backend: MealsBackend = getMealsBackend(),
): Promise<Record<string, RecipeDoc>> {
  const uniqueIds = Array.from(
    new Set(meals.filter((meal) => !meal.isCooked).map((meal) => meal.recipeId)),
  )
  if (uniqueIds.length === 0) return {}

  const docs = await Promise.all(uniqueIds.map((id) => backend.getRecipeDoc(id)))
  const recipesById: Record<string, RecipeDoc> = {}
  for (const doc of docs) {
    if (doc) recipesById[doc.id] = doc
  }
  return recipesById
}

export interface MealNotOnList {
  recipeId: string
  title: string
  reason: 'formatting' | 'no-ingredients' | 'not-found'
}

/**
 * Finds planned meals that add nothing to the shopping list because their recipe has no
 * ingredients saved (for example pasted text that was never formatted) or no longer exists.
 * Recipes that are still loading (not in `resolvedIds`) are left out.
 */
export function findMealsNotOnList(
  meals: readonly PlannedMeal[],
  recipesById: Record<string, RecipeDoc>,
  resolvedIds: readonly string[],
): MealNotOnList[] {
  const out: MealNotOnList[] = []
  for (const meal of meals) {
    if (meal.isCooked || !resolvedIds.includes(meal.recipeId)) continue
    const recipe = recipesById[meal.recipeId]
    if (!recipe) {
      out.push({ recipeId: meal.recipeId, title: '', reason: 'not-found' })
      continue
    }
    if (extractScaledRecipeLines(recipe, 1).length > 0) continue
    const isFormatting =
      recipe.normalizationStatus === 'pending' || recipe.normalizationStatus === 'processing'
    out.push({
      recipeId: meal.recipeId,
      title: recipe.title?.trim() || 'Untitled Recipe',
      reason: isFormatting ? 'formatting' : 'no-ingredients',
    })
  }
  return out
}

function parseIsoDateLocal(isoDate: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) {
    throw new Error(`Expected YYYY-MM-DD date, got: ${isoDate}`)
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  return new Date(year, month - 1, day)
}

function formatIsoDateLocal(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/** Shifts a Monday ISO date (`YYYY-MM-DD`) by `deltaWeeks` in local calendar time. */
export function shiftWeekIso(weekStartIso: string, deltaWeeks: number): string {
  const date = parseIsoDateLocal(weekStartIso)
  date.setDate(date.getDate() + deltaWeeks * 7)
  return formatIsoDateLocal(date)
}

/** Formats a Monday-to-Sunday week range label, e.g. `Dec 21 – Dec 27` or `Dec 28 – Jan 3`. */
export function formatWeekRange(weekStartIso: string): string {
  const start = parseIsoDateLocal(weekStartIso)
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)
  const startLabel = `${MONTH_SHORT[start.getMonth()]} ${start.getDate()}`
  const endLabel = `${MONTH_SHORT[end.getMonth()]} ${end.getDate()}`
  return `${startLabel} – ${endLabel}`
}

/** Returns `'This Week'`, `'Next Week'`, `'Last Week'`, or `null` relative to `todayMondayIso`. */
export function getWeekRelativeLabel(
  weekStartIso: string,
  todayMondayIso: string,
): 'This Week' | 'Next Week' | 'Last Week' | null {
  if (weekStartIso === todayMondayIso) return 'This Week'
  if (weekStartIso === shiftWeekIso(todayMondayIso, 1)) return 'Next Week'
  if (weekStartIso === shiftWeekIso(todayMondayIso, -1)) return 'Last Week'
  return null
}

/**
 * Groups grocery items strictly in `aisleOrder`, folding any aisle absent from
 * `aisleOrder` into `'Other'` (placed at its position in `aisleOrder`, or at the end).
 * Empty aisles are omitted and items within each aisle are sorted by `displayName`.
 */
export function groupGroceryItemsByAisle(
  items: readonly GroceryItem[],
  aisleOrder: readonly string[],
): GroceryAisleGroup[] {
  if (items.length === 0) return []

  const canonicalByLower = new Map<string, string>()
  const orderedAisles: string[] = []
  for (const aisle of aisleOrder) {
    const trimmed = aisle.trim()
    if (!trimmed) continue
    const lower = trimmed.toLowerCase()
    if (canonicalByLower.has(lower)) continue
    canonicalByLower.set(lower, trimmed)
    orderedAisles.push(trimmed)
  }

  const otherLabel = canonicalByLower.get('other') ?? 'Other'
  const buckets = new Map<string, GroceryItem[]>()

  for (const item of items) {
    const rawAisle = item.aisle?.trim() ?? ''
    const resolved = canonicalByLower.get(rawAisle.toLowerCase()) ?? otherLabel
    let bucket = buckets.get(resolved)
    if (!bucket) {
      bucket = []
      buckets.set(resolved, bucket)
    }
    bucket.push(item)
  }

  const groups: GroceryAisleGroup[] = []
  const seen = new Set<string>()

  for (const aisle of orderedAisles) {
    const bucket = buckets.get(aisle)
    if (!bucket || bucket.length === 0) continue
    bucket.sort((a, b) => a.displayName.localeCompare(b.displayName))
    groups.push({ aisle, items: bucket })
    seen.add(aisle)
  }

  // Append fallback Other group if 'Other' was not present in aisleOrder.
  if (!seen.has(otherLabel)) {
    const fallback = buckets.get(otherLabel)
    if (fallback && fallback.length > 0) {
      fallback.sort((a, b) => a.displayName.localeCompare(b.displayName))
      groups.push({ aisle: otherLabel, items: fallback })
    }
  }

  return groups
}

/**
 * Formats unique recipe sources for a grocery item (`Recipe A · Recipe B`, or
 * `Recipe A (½ cup carrots, diced)` for store-unit optimized items so shoppers can see
 * how recipe prep amounts mapped to store units).
 */
export function formatGrocerySources(item: GroceryItem): string {
  if (item.isManual) return 'Added manually'
  const byTitle = new Map<string, { title: string; amounts: string[] }>()
  for (const source of item.sourceBreakdown) {
    const title = source.recipeTitle?.trim()
    if (!title) continue
    const key = title.toLowerCase()
    const amount = source.amountText?.trim() ?? ''
    const existing = byTitle.get(key)
    if (!existing) {
      byTitle.set(key, { title, amounts: amount ? [amount] : [] })
    } else if (amount && !existing.amounts.includes(amount)) {
      existing.amounts.push(amount)
    }
  }

  return [...byTitle.values()]
    .map(({ title, amounts }) =>
      item.isStoreOptimized && amounts.length > 0 ? `${title} (${amounts.join(' + ')})` : title,
    )
    .join(' · ')
}
