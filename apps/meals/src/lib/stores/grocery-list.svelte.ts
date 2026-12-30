import {
  classifyAisle,
  ingredientKey,
  usableGroceryItems,
  type GroceryItem,
  type GroceryListDoc,
  type PlannedMeal,
  type RecipeDoc,
} from '@emilio/culinary'
import {
  getMealsBackend,
  isTestModeActive,
  isValidWeekId,
  mealsApiUrl,
  type MealsBackend,
  type Unsubscribe,
} from '$lib/firebase/client'
import { buildGroceryPatch, fetchPlannedRecipes } from '$lib/recipes/grocery-sync'
import { getMondayIso } from './weekly-plan.svelte'

export interface GroceryListStoreOptions {
  useSmartStoreUnits?: () => boolean
  fetchImpl?: typeof fetch
}

export function createGroceryListStore(
  getBackend: () => MealsBackend = getMealsBackend,
  options: GroceryListStoreOptions = {},
) {
  let activeFamilyId = $state<string | null>(null)
  let weekStartDate = $state<string>(getMondayIso())
  let list = $state.raw<GroceryListDoc | null>(null)
  let loading = $state<boolean>(false)
  let error = $state<string | null>(null)
  let generating = $state<boolean>(false)
  let generationError = $state<string | null>(null)

  const shouldUseSmartStoreUnits =
    options.useSmartStoreUnits ?? (() => getBackend === getMealsBackend && !isTestModeActive())

  const items = $derived<GroceryItem[]>(
    Object.values(list?.itemsByKey ?? {}).sort((a, b) =>
      (a.displayName ?? '').localeCompare(b.displayName ?? ''),
    ),
  )

  let unsubList: Unsubscribe | null = null
  let syncRequestSeq = 0
  let generateRequestSeq = 0
  let inFlightGenerateWeek: string | null = null
  let queuedGenerate: { weekStartDate: string; force: boolean } | null = null

  function clearListener() {
    unsubList?.()
    unsubList = null
  }

  function subscribe() {
    clearListener()
    error = null
    generationError = null
    generating = false
    inFlightGenerateWeek = null
    queuedGenerate = null
    list = null
    syncRequestSeq += 1
    generateRequestSeq += 1

    if (!activeFamilyId) {
      loading = false
      return
    }

    loading = true
    unsubList = getBackend().subscribeGroceryList(
      activeFamilyId,
      weekStartDate,
      (doc) => {
        list = doc ? { ...doc, itemsByKey: usableGroceryItems(doc.itemsByKey) } : null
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
    generateRequestSeq += 1
    inFlightGenerateWeek = null
    queuedGenerate = null
    activeFamilyId = null
    weekStartDate = getMondayIso()
    list = null
    loading = false
    error = null
    generating = false
    generationError = null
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

  function clearGenerationError() {
    generationError = null
  }

  /**
   * Calls the server-side AI grocery organizer (`POST /api/grocery/generate`) so all planned
   * recipe ingredients are combined and converted into common grocery-store purchasable units
   * while preserving check-offs, manual staples, and Quick Pantry Sweep decisions.
   *
   * Rapid consecutive meal edits coalesce into at most one trailing refresh after the active
   * request completes, preventing overlapping AI calls or dropped plan changes.
   */
  async function generateStoreList(
    targetWeekStartDate?: string,
    opts: { force?: boolean } = {},
  ): Promise<void> {
    const familyId = activeFamilyId
    const targetWeek = targetWeekStartDate ?? weekStartDate
    if (!familyId) return
    if (!isValidWeekId(targetWeek) || weekStartDate !== targetWeek) return

    if (inFlightGenerateWeek === targetWeek) {
      queuedGenerate = {
        weekStartDate: targetWeek,
        force: Boolean(opts.force || queuedGenerate?.force),
      }
      return
    }

    const requestId = ++generateRequestSeq
    inFlightGenerateWeek = targetWeek
    generating = true
    generationError = null

    const fetchImpl = options.fetchImpl ?? fetch

    try {
      const response = await fetchImpl(mealsApiUrl('/api/grocery/generate'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          weekStartDate: targetWeek,
          ...(opts.force ? { force: true } : {}),
        }),
      })

      if (
        requestId !== generateRequestSeq ||
        activeFamilyId !== familyId ||
        weekStartDate !== targetWeek
      ) {
        return
      }

      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null
        const message =
          body?.error || 'Could not organize your grocery list right now. Please tap Refresh list.'
        generationError = message
        throw new Error(message)
      }
    } catch (err) {
      if (
        requestId === generateRequestSeq &&
        activeFamilyId === familyId &&
        weekStartDate === targetWeek &&
        !generationError
      ) {
        generationError =
          err instanceof Error
            ? err.message
            : 'Could not organize your grocery list right now. Please tap Refresh list.'
      }
      throw err
    } finally {
      if (requestId === generateRequestSeq) {
        inFlightGenerateWeek = null
        const pending = queuedGenerate
        queuedGenerate = null
        if (
          pending &&
          pending.weekStartDate === weekStartDate &&
          activeFamilyId === familyId
        ) {
          void generateStoreList(pending.weekStartDate, { force: pending.force }).catch(() => {
            // Error already surfaced via generationError
          })
        } else {
          generating = false
        }
      }
    }
  }

  /**
   * Synchronizes the active week's grocery list after a weekly plan edit.
   * In production, triggers the server-side AI store-unit organizer so ingredients appear in
   * real grocery-store units; in test mode / deterministic unit tests, applies the local atomic
   * patch directly.
   */
  async function syncFromPlan(
    meals: readonly PlannedMeal[],
    staples: readonly string[],
    expectedWeekStartDate?: string,
  ): Promise<void> {
    const familyId = activeFamilyId
    const targetWeek = expectedWeekStartDate ?? weekStartDate
    if (!familyId) return
    if (weekStartDate !== targetWeek) return

    if (shouldUseSmartStoreUnits()) {
      await generateStoreList(targetWeek, { force: false })
      return
    }

    if (loading) return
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
    get generating() {
      return generating
    },
    get generationError() {
      return generationError
    },
    get smartStoreUnitsEnabled() {
      return shouldUseSmartStoreUnits()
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
    generateStoreList,
    clearGenerationError,
  }
}

export const groceryListStore = createGroceryListStore()
