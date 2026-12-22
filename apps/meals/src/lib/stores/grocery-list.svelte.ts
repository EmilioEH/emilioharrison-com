import {
  classifyAisle,
  consolidateGroceryList,
  ingredientKey,
  mergeGroceryItemsByKey,
  type GroceryItem,
  type GroceryListDoc,
  type PlannedMeal,
  type RecipeDoc,
} from '@emilio/culinary'
import { getMealsBackend, isValidWeekId, type Unsubscribe } from '$lib/firebase/client'
import { getMondayIso } from './weekly-plan.svelte'

let activeFamilyId = $state<string | null>(null)
let weekStartDate = $state<string>(getMondayIso())
let list = $state<GroceryListDoc | null>(null)
let loading = $state<boolean>(false)
let error = $state<string | null>(null)

const items = $derived<GroceryItem[]>(
  Object.values(list?.itemsByKey ?? {}).sort((a, b) =>
    (a.displayName ?? '').localeCompare(b.displayName ?? ''),
  ),
)

let unsubList: Unsubscribe | null = null

function clearListener() {
  unsubList?.()
  unsubList = null
}

function subscribe() {
  clearListener()
  error = null

  if (!activeFamilyId) {
    list = null
    loading = false
    return
  }

  loading = true
  unsubList = getMealsBackend().subscribeGroceryList(
    activeFamilyId,
    weekStartDate,
    (doc) => {
      list = doc
      loading = false
    },
    (err) => {
      error = err.message
      loading = false
    },
  )
}

function bind(familyId: string | null, isoMonday?: string) {
  const nextWeek = isoMonday && isValidWeekId(isoMonday) ? isoMonday : weekStartDate
  if (
    familyId === activeFamilyId &&
    nextWeek === weekStartDate &&
    (familyId === null || unsubList !== null)
  ) {
    return
  }
  activeFamilyId = familyId
  weekStartDate = nextWeek
  subscribe()
}

function reset() {
  clearListener()
  activeFamilyId = null
  weekStartDate = getMondayIso()
  list = null
  loading = false
  error = null
}

function setWeek(isoMonday: string) {
  if (!isValidWeekId(isoMonday)) {
    throw new Error(`Expected Monday ISO date (YYYY-MM-DD), got: ${isoMonday}`)
  }
  if (isoMonday === weekStartDate && (activeFamilyId === null || unsubList !== null)) return
  weekStartDate = isoMonday
  subscribe()
}

async function setChecked(key: string, checked: boolean): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot update grocery item without an active household.')
  }
  const existing = list?.itemsByKey[key]
  if (!existing) return
  error = null
  try {
    await getMealsBackend().applyGroceryPatch(
      activeFamilyId,
      weekStartDate,
      {
        fields: [
          {
            key,
            fields: {
              isChecked: checked,
              ...(checked && existing.addedDeltaText ? { addedDeltaText: undefined } : {}),
              updatedAt: new Date().toISOString(),
            },
          },
        ],
      },
      list,
    )
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to update grocery item.'
    throw err
  }
}

async function setPantrySkipped(key: string, skipped: boolean): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot update pantry status without an active household.')
  }
  if (!list?.itemsByKey[key]) return
  error = null
  try {
    await getMealsBackend().applyGroceryPatch(
      activeFamilyId,
      weekStartDate,
      {
        fields: [
          {
            key,
            fields: {
              isPantrySkipped: skipped,
              pantrySweepReviewed: true,
              updatedAt: new Date().toISOString(),
            },
          },
        ],
      },
      list,
    )
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to update pantry item.'
    throw err
  }
}

function createManualKey(name: string): string {
  const slug =
    ingredientKey(name)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'item'
  const suffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10)
  return `manual:${slug}-${suffix}`
}

async function addManualItem(name: string, amountText: string, aisle?: string): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot add grocery item without an active household.')
  }
  const cleanName = name.trim()
  if (!cleanName) return

  const key = createManualKey(cleanName)
  const resolvedAisle = aisle?.trim() || classifyAisle(cleanName)
  const item: GroceryItem = {
    key,
    name: ingredientKey(cleanName) || cleanName.toLowerCase(),
    displayName: cleanName,
    aisle: resolvedAisle,
    amountText: amountText.trim(),
    sourceRecipeIds: [],
    sourceBreakdown: [],
    isPantryStaple: false,
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: true,
    updatedAt: new Date().toISOString(),
  }

  error = null
  try {
    await getMealsBackend().applyGroceryPatch(
      activeFamilyId,
      weekStartDate,
      { set: { [key]: item } },
      list,
    )
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to add manual item.'
    throw err
  }
}

async function removeManualItem(key: string): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot remove grocery item without an active household.')
  }
  const existing = list?.itemsByKey[key]
  if (!existing && !key.startsWith('manual:')) return
  if (existing && !existing.isManual && !key.startsWith('manual:')) return

  error = null
  try {
    await getMealsBackend().applyGroceryPatch(
      activeFamilyId,
      weekStartDate,
      { remove: [key] },
      list,
    )
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to remove manual item.'
    throw err
  }
}

async function syncDerivedFromPlan(
  meals: readonly PlannedMeal[],
  recipesById: Record<string, RecipeDoc>,
  staples: readonly string[],
): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot sync grocery list without an active household.')
  }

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

  const derived = consolidateGroceryList(planMeals, { householdStaples: staples })
  const { nextItemsByKey, changedKeys, removedKeys } = mergeGroceryItemsByKey(
    list?.itemsByKey,
    derived,
  )

  if (changedKeys.length === 0 && removedKeys.length === 0 && list !== null) {
    return
  }

  const setMap: Record<string, GroceryItem> = {}
  for (const key of changedKeys) {
    setMap[key] = nextItemsByKey[key]
  }

  error = null
  try {
    await getMealsBackend().applyGroceryPatch(
      activeFamilyId,
      weekStartDate,
      {
        ...(changedKeys.length > 0 ? { set: setMap } : {}),
        ...(removedKeys.length > 0 ? { remove: removedKeys } : {}),
      },
      list,
    )
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to sync grocery list.'
    throw err
  }
}

export const groceryListStore = {
  get weekStartDate() {
    return weekStartDate
  },
  get list() {
    return list
  },
  get items() {
    return items
  },
  get loading() {
    return loading
  },
  get error() {
    return error
  },
  bind,
  reset,
  setWeek,
  setChecked,
  setPantrySkipped,
  addManualItem,
  removeManualItem,
  syncDerivedFromPlan,
}
