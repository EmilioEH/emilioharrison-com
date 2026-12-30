import type { PlannedMeal, WeeklyPlanDoc } from '@emilio/culinary'
import { describe, expect, it } from 'vitest'
import type { MealsBackend, PlanSnapshotMeta } from '$lib/firebase/client'
import { createMockBackend, TEST_FAMILY_ID } from '$lib/firebase/test-fixtures'
import { createWeeklyPlanStore } from './weekly-plan.svelte'

const WEEK = '2026-12-28'

function meal(recipeId: string, overrides: Partial<PlannedMeal> = {}): PlannedMeal {
  return {
    recipeId,
    day: null,
    servingsMultiplier: 1,
    isCooked: false,
    addedAt: '2026-12-28T12:00:00.000Z',
    ...overrides,
  }
}

/** A shared week on the server, plus a phone that only hears about it when `deliver` is called. */
function slowPhone(serverMeals: PlannedMeal[]) {
  const server = { meals: serverMeals }
  let onNext: ((doc: WeeklyPlanDoc | null, meta?: PlanSnapshotMeta) => void) | null = null
  let onError: ((err: Error) => void) | undefined
  const backend: MealsBackend = {
    ...createMockBackend(),
    subscribeWeeklyPlan(_familyId, _weekId, next, err) {
      onNext = next
      onError = err
      return () => {}
    },
    async updateWeeklyPlan(_familyId, _weekId, change) {
      const next = change(server.meals)
      if (next) server.meals = next
      return server.meals
    },
  }
  const store = createWeeklyPlanStore(() => backend)
  store.bind(TEST_FAMILY_ID, WEEK)
  return {
    store,
    server,
    deliver: (meals: PlannedMeal[] | null, meta?: PlanSnapshotMeta) =>
      onNext!(
        meals ? { weekStartDate: WEEK, updatedAt: '2026-12-28T12:00:00.000Z', meals } : null,
        meta,
      ),
    fail: (message: string) => onError?.(new Error(message)),
  }
}

const ids = (meals: readonly PlannedMeal[]) => meals.map((m) => m.recipeId)

describe('weekly plan is never replaced by a phone that has not seen it', () => {
  it('keeps every planned dinner when a recipe is added before the week has loaded', async () => {
    const phone = slowPhone([meal('mon'), meal('tue'), meal('wed'), meal('thu')])
    expect(phone.store.loading).toBe(true)

    await phone.store.addMeal('pizza')

    expect(ids(phone.server.meals)).toEqual(['mon', 'tue', 'wed', 'thu', 'pizza'])
    expect(ids(phone.store.meals)).toEqual(['mon', 'tue', 'wed', 'thu', 'pizza'])
  })

  it('keeps every planned dinner when a recipe is added after the week failed to load', async () => {
    const phone = slowPhone([meal('mon'), meal('tue')])
    phone.fail('network')

    await phone.store.addMeal('pizza')

    expect(ids(phone.server.meals)).toEqual(['mon', 'tue', 'pizza'])
  })

  it('keeps meals another phone added that this phone has not heard about yet', async () => {
    const phone = slowPhone([meal('soup')])
    phone.deliver([meal('soup')])
    phone.server.meals = [meal('soup'), meal('partner-1'), meal('partner-2')]

    await phone.store.addMeal('mine')

    expect(ids(phone.server.meals)).toEqual(['soup', 'partner-1', 'partner-2', 'mine'])
  })

  it('marks a meal cooked on both phones instead of flipping it back', async () => {
    const phone = slowPhone([meal('soup')])
    phone.deliver([meal('soup')])
    phone.server.meals = [meal('soup', { isCooked: true })]

    await phone.store.toggleCooked('soup')

    expect(phone.server.meals[0].isCooked).toBe(true)
  })

  it('says the week could not be reached instead of showing it as empty when there is no signal', () => {
    const phone = slowPhone([meal('mon')])
    phone.deliver(null, { confirmed: false })

    expect(phone.store.loading).toBe(true)
    expect(phone.store.error).toMatch(/signal/i)

    phone.deliver([meal('mon')], { confirmed: true })
    expect(phone.store.loading).toBe(false)
    expect(phone.store.error).toBeNull()
    expect(ids(phone.store.meals)).toEqual(['mon'])
  })
})
