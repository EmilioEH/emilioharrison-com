import {
  classifyAisle,
  ingredientKey,
  type GroceryItem,
  type GroceryListDoc,
  type PlannedMeal,
  type RecipeDoc,
} from '@emilio/culinary'
import {
  getMealsBackend,
  isValidWeekId,
  type MealsBackend,
  type Unsubscribe,
} from '$lib/firebase/client'
import { buildGroceryPatch, fetchPlannedRecipes } from '$lib/recipes/grocery-sync'
import { getMondayIso } from './weekly-plan.svelte'

export function createGroceryListStore(getBackend: () => MealsBackend = getMealsBackend) {
  let activeFamilyId = $state<string | null>(null)
  let weekStartDate = $state<string>(getMondayIso())
  let list = $state.raw<GroceryListDoc | null>(null)
  let loading = $state<boolean>(false)
  let error = $state<string | null>(null)

  const items = $derived<GroceryItem[]>(
    Object.values(list?.itemsByKey ?? {}).sort((a, b) =>
      (a.displayName ?? '').localeCompare(b.displayName ?? ''),
    ),
  )

  let unsubList: Unsubscribe | null = null
  let syncRequestSeq = 0

  function clearListener() {
    unsubList?.()
    unsubList = null
  }

  function subscribe() {
    clearListener()
    error = null
    list = null
    syncRequestSeq += 1

    if (!activeFamilyId) {
      loading = false
      return
    }

    loading = true
    unsubList = getBackend().subscribeGroceryList(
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
    syncRequestSeq += 1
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
      await getBackend().applyGroceryPatch(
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
      await getBackend().applyGroceryPatch(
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

  async function setPantrySweepBatch(
    updates: ReadonlyArray<{ key: string; skipped: boolean }>,
  ): Promise<void> {
    if (!activeFamilyId) {
      throw new Error('Cannot update pantry status without an active household.')
    }
    const now = new Date().toISOString()
    const fields = updates
      .filter((entry) => Boolean(list?.itemsByKey[entry.key]))
      .map((entry) => ({
        key: entry.key,
        fields: {
          isPantrySkipped: entry.skipped,
          pantrySweepReviewed: true,
          updatedAt: now,
        },
      }))
    if (fields.length === 0) return

    error = null
    try {
      await getBackend().applyGroceryPatch(activeFamilyId, weekStartDate, { fields }, list)
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to update pantry items.'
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
      await getBackend().applyGroceryPatch(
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
      await getBackend().applyGroceryPatch(activeFamilyId, weekStartDate, { remove: [key] }, list)
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to remove manual item.'
      throw err
    }
  }

  async function syncDerivedFromPlan(
    meals: readonly PlannedMeal[],
    recipesById: Record<string, RecipeDoc>,
    staples: readonly string[],
    expectedWeekStartDate?: string,
  ): Promise<void> {
    if (!activeFamilyId) {
      throw new Error('Cannot sync grocery list without an active household.')
    }

    // Never compute a diff against an unloaded list or a mismatched week — doing so would
    // treat `previousItemsByKey` as `undefined` and clobber existing check-offs / pantry choices.
    if (loading) return
    if (expectedWeekStartDate && expectedWeekStartDate !== weekStartDate) return
    if (list !== null && list.weekStartDate !== weekStartDate) return

    const patch = buildGroceryPatch(list?.itemsByKey, meals, recipesById, staples)
    if (!patch.hasChanges) {
      return
    }

    error = null
    try {
      await getBackend().applyGroceryPatch(
        activeFamilyId,
        weekStartDate,
        {
          ...(patch.set ? { set: patch.set } : {}),
          ...(patch.remove ? { remove: patch.remove } : {}),
        },
        list,
      )
    } catch (err) {
      error = err instanceof Error ? err.message : 'Failed to sync grocery list.'
      throw err
    }
  }

  /**
   * Fetches the active week's uncooked planned recipes (3–7 docs) and applies a targeted
   * atomic grocery patch. Bails out cleanly while `loading` is true or if the active week
   * does not match `expectedWeekStartDate`, preventing clobbering of existing check-offs.
   */
  async function syncFromPlan(
    meals: readonly PlannedMeal[],
    staples: readonly string[],
    expectedWeekStartDate?: string,
  ): Promise<void> {
    const familyId = activeFamilyId
    const targetWeek = expectedWeekStartDate ?? weekStartDate
    if (!familyId) return
    if (loading || weekStartDate !== targetWeek) return
    if (list !== null && list.weekStartDate !== targetWeek) return

    const requestId = ++syncRequestSeq
    const recipesById = await fetchPlannedRecipes(meals, getBackend())

    if (
      requestId !== syncRequestSeq ||
      activeFamilyId !== familyId ||
      weekStartDate !== targetWeek ||
      loading ||
      (list !== null && list.weekStartDate !== targetWeek)
    ) {
      return
    }

    await syncDerivedFromPlan(meals, recipesById, staples, targetWeek)
  }

  return {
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
    setPantrySweepBatch,
    addManualItem,
    removeManualItem,
    syncDerivedFromPlan,
    syncFromPlan,
  }
}

export const groceryListStore = createGroceryListStore()
