import { describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_PANTRY_STAPLES,
  type GroceryListDoc,
  type PlannedMeal,
  type RecipeDoc,
  type WeeklyPlanDoc,
} from '@emilio/culinary'
import type { GroceryPatch, MealsBackend } from '$lib/firebase/client'
import {
  createInitialTestRecipes,
  createMockBackend,
  TEST_FAMILY_ID,
} from '$lib/firebase/test-fixtures'
import { buildGroceryPatch } from '$lib/recipes/grocery-sync'
import { createGroceryListStore } from './grocery-list.svelte'
import { createWeeklyPlanStore } from './weekly-plan.svelte'

function deferred<T = void>() {
  let resolve!: (value: T | PromiseLike<T>) => void
  let reject!: (reason?: unknown) => void
  const promise = new Promise<T>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

function makeMeal(recipeId: string, overrides: Partial<PlannedMeal> = {}): PlannedMeal {
  return {
    recipeId,
    day: null,
    servingsMultiplier: 1,
    isCooked: false,
    addedAt: '2026-12-21T12:00:00.000Z',
    ...overrides,
  }
}

describe('groceryListStore loading & week-mismatch guards', () => {
  it('bails out of syncFromPlan and syncDerivedFromPlan while loading is true without clobbering remote check-offs or pantry choices', async () => {
    const baseBackend = createMockBackend()
    const weekId = '2026-12-21'
    const recipes = createInitialTestRecipes()
    const recipesById: Record<string, RecipeDoc> = Object.fromEntries(
      recipes.map((r) => [r.id, r]),
    )

    // Pre-populate a remote grocery doc with an active check-off and a pantry-skip decision.
    const initialPatch = buildGroceryPatch(
      undefined,
      [makeMeal('recipe-chicken')],
      recipesById,
      DEFAULT_PANTRY_STAPLES,
    )
    const remoteItems = structuredClone(initialPatch.nextItemsByKey)
    const flourKey = Object.keys(remoteItems).find((k) => k.includes('flour'))!
    const oilKey = Object.keys(remoteItems).find((k) => k.includes('olive oil'))!
    remoteItems[flourKey].isChecked = true
    remoteItems[oilKey].pantrySweepReviewed = true
    remoteItems[oilKey].isPantrySkipped = true

    const remoteDoc: GroceryListDoc = {
      weekStartDate: weekId,
      updatedAt: '2026-12-21T12:00:00.000Z',
      itemsByKey: remoteItems,
    }

    let deliverSnapshot: ((doc: GroceryListDoc | null) => void) | null = null
    const applyPatchSpy = vi.fn(
      async (
        familyId: string,
        wId: string,
        patch: GroceryPatch,
        fallbackDoc?: GroceryListDoc | null,
      ) => {
        await baseBackend.applyGroceryPatch(familyId, wId, patch, fallbackDoc)
      },
    )
    const getRecipeSpy = vi.fn((id: string) => baseBackend.getRecipeDoc(id))

    const asyncBackend: MealsBackend = {
      ...baseBackend,
      subscribeGroceryList(_familyId, _wId, onNext) {
        deliverSnapshot = onNext
        return () => {
          deliverSnapshot = null
        }
      },
      getRecipeDoc: getRecipeSpy,
      applyGroceryPatch: applyPatchSpy,
    }

    await baseBackend.saveGroceryList(TEST_FAMILY_ID, weekId, remoteItems)

    const store = createGroceryListStore(() => asyncBackend)
    store.bind(TEST_FAMILY_ID, weekId)
    expect(store.loading).toBe(true)
    expect(store.list).toBeNull()

    // While grocery list snapshot has not arrived yet, syncing MUST bail out cleanly.
    const nextMeals = [makeMeal('recipe-chicken'), makeMeal('recipe-pasta')]
    await store.syncFromPlan(nextMeals, DEFAULT_PANTRY_STAPLES, weekId)
    await store.syncDerivedFromPlan(nextMeals, recipesById, DEFAULT_PANTRY_STAPLES, weekId)

    expect(getRecipeSpy).not.toHaveBeenCalled()
    expect(applyPatchSpy).not.toHaveBeenCalled()

    // Deliver the initial snapshot with existing check-off and pantry choice.
    deliverSnapshot!(remoteDoc)
    expect(store.loading).toBe(false)

    // Mismatched week also bails out without touching the active week.
    await store.syncFromPlan(nextMeals, DEFAULT_PANTRY_STAPLES, '2026-12-28')
    expect(applyPatchSpy).not.toHaveBeenCalled()

    // Now sync for the matching, loaded week -> preserves flour check-off and oil pantry skip.
    await store.syncFromPlan(nextMeals, DEFAULT_PANTRY_STAPLES, weekId)
    expect(applyPatchSpy).toHaveBeenCalledTimes(1)

    const [, , patch] = applyPatchSpy.mock.calls[0]
    // Flour wasn't modified by adding pasta -> stays checked and completely omitted from patch.
    expect(patch.set?.[flourKey]).toBeUndefined()
    // Olive oil quantity grew, and its pantry-skip decision was preserved.
    expect(patch.set?.[oilKey]?.isPantrySkipped).toBe(true)
    expect(patch.set?.[oilKey]?.pantrySweepReviewed).toBe(true)
  })

  it('aborts in-flight syncFromPlan when switching weeks while fetching recipes', async () => {
    const baseBackend = createMockBackend()
    const week1 = '2026-12-21'
    const week2 = '2026-12-28'
    const recipeGate = deferred<RecipeDoc | null>()
    const applyPatchSpy = vi.fn(async () => {})

    const asyncBackend: MealsBackend = {
      ...baseBackend,
      getRecipeDoc: vi.fn(() => recipeGate.promise),
      applyGroceryPatch: applyPatchSpy,
    }

    const store = createGroceryListStore(() => asyncBackend)
    store.bind(TEST_FAMILY_ID, week1)
    expect(store.loading).toBe(false)

    const inFlight = store.syncFromPlan([makeMeal('recipe-chicken')], DEFAULT_PANTRY_STAPLES, week1)

    // User switches to next week before recipe fetch finishes.
    store.setWeek(week2)
    recipeGate.resolve(createInitialTestRecipes()[0])
    await inFlight

    expect(applyPatchSpy).not.toHaveBeenCalled()
  })

  it('delegates syncFromPlan to POST /api/grocery/generate in smart store-unit mode and coalesces rapid refreshes', async () => {
    const baseBackend = createMockBackend()
    const weekId = '2026-12-21'
    const applyPatchSpy = vi.fn(async () => {})
    const firstGate = deferred<Response>()
    const fetchCalls: Array<{ url: string; body: unknown }> = []

    const fetchImpl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const parsedBody = init?.body ? JSON.parse(String(init.body)) : null
      fetchCalls.push({ url: String(input), body: parsedBody })
      if (fetchCalls.length === 1) {
        return firstGate.promise
      }
      return new Response(
        JSON.stringify({ status: 'complete', weekStartDate: weekId, planSignature: 'v1:1234', itemCount: 5 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    }) as unknown as typeof fetch

    const store = createGroceryListStore(
      () => ({ ...baseBackend, applyGroceryPatch: applyPatchSpy }),
      { useSmartStoreUnits: () => true, fetchImpl },
    )
    store.bind(TEST_FAMILY_ID, weekId)

    const p1 = store.syncFromPlan([makeMeal('recipe-chicken')], DEFAULT_PANTRY_STAPLES, weekId)
    expect(store.generating).toBe(true)

    // Two rapid edits while request 1 is in flight coalesce into one trailing refresh
    await store.syncFromPlan(
      [makeMeal('recipe-chicken'), makeMeal('recipe-pasta')],
      DEFAULT_PANTRY_STAPLES,
      weekId,
    )
    await store.generateStoreList(weekId, { force: true })

    expect(fetchCalls).toHaveLength(1)
    expect(fetchCalls[0]).toEqual({
      url: '/protected/meals/api/grocery/generate',
      body: { weekStartDate: weekId },
    })

    firstGate.resolve(
      new Response(
        JSON.stringify({ status: 'complete', weekStartDate: weekId, planSignature: 'v1:0001', itemCount: 4 }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      ),
    )
    await p1
    // Allow trailing queued call microtask to settle
    await new Promise((r) => setTimeout(r, 0))

    expect(fetchCalls).toHaveLength(2)
    expect(fetchCalls[1]).toEqual({
      url: '/protected/meals/api/grocery/generate',
      body: { weekStartDate: weekId, force: true },
    })
    expect(store.generating).toBe(false)
    expect(store.generationError).toBeNull()
    expect(applyPatchSpy).not.toHaveBeenCalled()
  })
})

describe('weeklyPlanStore serialized mutations', () => {
  it('serializes rapid consecutive edits against optimistic state so no meal edits are dropped', async () => {
    const baseBackend = createMockBackend()
    const weekId = '2026-12-21'
    let planListener: ((doc: WeeklyPlanDoc | null) => void) | null = null
    const saveGates: Array<{
      meals: PlannedMeal[]
      gate: ReturnType<typeof deferred<void>>
    }> = []

    const asyncBackend: MealsBackend = {
      ...baseBackend,
      subscribeWeeklyPlan(_familyId, _wId, onNext) {
        planListener = onNext
        onNext(null)
        return () => {
          planListener = null
        }
      },
      saveWeeklyPlan(_familyId, _wId, meals) {
        const gate = deferred<void>()
        saveGates.push({ meals: structuredClone(meals), gate })
        return gate.promise
      },
    }

    const store = createWeeklyPlanStore(() => asyncBackend)
    store.bind(TEST_FAMILY_ID, weekId)

    // Fire 4 rapid edits synchronously before any network save or onSnapshot returns.
    const p1 = store.addMeal('recipe-chicken')
    const p2 = store.addMeal('recipe-pasta')
    const p3 = store.setMultiplier('recipe-chicken', 2)
    const p4 = store.toggleCooked('recipe-pasta')

    // Only the first write starts immediately (strictly serialized).
    await Promise.resolve()
    expect(saveGates).toHaveLength(1)
    expect(saveGates[0].meals.map((m) => m.recipeId)).toEqual(['recipe-chicken'])

    // Resolve save 1 WITHOUT firing onSnapshot yet — save 2 must still see recipe-chicken!
    saveGates[0].gate.resolve()
    await p1
    await Promise.resolve()

    expect(saveGates).toHaveLength(2)
    expect(saveGates[1].meals.map((m) => m.recipeId)).toEqual(['recipe-chicken', 'recipe-pasta'])

    saveGates[1].gate.resolve()
    await p2
    await Promise.resolve()

    expect(saveGates).toHaveLength(3)
    expect(saveGates[2].meals.find((m) => m.recipeId === 'recipe-chicken')?.servingsMultiplier).toBe(
      2,
    )
    expect(saveGates[2].meals.find((m) => m.recipeId === 'recipe-pasta')).toBeDefined()

    saveGates[2].gate.resolve()
    await p3
    await Promise.resolve()

    expect(saveGates).toHaveLength(4)
    expect(saveGates[3].meals.find((m) => m.recipeId === 'recipe-chicken')?.servingsMultiplier).toBe(
      2,
    )
    expect(saveGates[3].meals.find((m) => m.recipeId === 'recipe-pasta')?.isCooked).toBe(true)

    saveGates[3].gate.resolve()
    const finalMeals = await p4
    expect(finalMeals).toHaveLength(2)
    expect(finalMeals.find((m) => m.recipeId === 'recipe-chicken')?.servingsMultiplier).toBe(2)
    expect(finalMeals.find((m) => m.recipeId === 'recipe-pasta')?.isCooked).toBe(true)

    // Delivering snapshot updates reactive store state cleanly.
    planListener!({
      weekStartDate: weekId,
      updatedAt: '2026-12-21T12:05:00.000Z',
      meals: finalMeals,
    })
    expect(store.meals).toHaveLength(2)
  })

  it('recovers cleanly when an earlier queued mutation fails and cancels stale queue on week switch', async () => {
    const baseBackend = createMockBackend()
    const week1 = '2026-12-21'
    const week2 = '2026-12-28'
    let failNext = true
    const savedCalls: Array<{ weekId: string; recipeIds: string[] }> = []

    const flakyBackend: MealsBackend = {
      ...baseBackend,
      async saveWeeklyPlan(familyId, wId, meals) {
        if (failNext) {
          failNext = false
          throw new Error('transient write failure')
        }
        savedCalls.push({ weekId: wId, recipeIds: meals.map((m) => m.recipeId) })
        await baseBackend.saveWeeklyPlan(familyId, wId, meals)
      },
    }

    const store = createWeeklyPlanStore(() => flakyBackend)
    store.bind(TEST_FAMILY_ID, week1)

    const pFail = store.addMeal('recipe-chicken')
    const pRecover = store.addMeal('recipe-pasta')

    await expect(pFail).rejects.toThrow('transient write failure')
    const recoveredMeals = await pRecover
    // Because pFail rejected, pRecover started from persisted empty plan rather than failed optimistic state.
    expect(recoveredMeals.map((m) => m.recipeId)).toEqual(['recipe-pasta'])
    expect(savedCalls).toEqual([{ weekId: week1, recipeIds: ['recipe-pasta'] }])

    // Switching weeks resets queue epoch cleanly.
    store.setWeek(week2)
    const week2Meals = await store.addMeal('recipe-legacy')
    expect(week2Meals.map((m) => m.recipeId)).toEqual(['recipe-legacy'])
    expect(savedCalls[1]).toEqual({ weekId: week2, recipeIds: ['recipe-legacy'] })
  })
})
