import type { DayKey, PlannedMeal, WeeklyPlanDoc } from '@emilio/culinary'
import {
  getMealsBackend,
  isValidWeekId,
  type MealsBackend,
  type Unsubscribe,
} from '$lib/firebase/client'

/** Returns the local-calendar Monday ISO date (`YYYY-MM-DD`) for the given date. */
export function getMondayIso(date: Date = new Date()): string {
  const local = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const dayOfWeek = local.getDay() // 0 = Sun, 1 = Mon, ...
  const delta = dayOfWeek === 0 ? -6 : 1 - dayOfWeek
  local.setDate(local.getDate() + delta)
  const year = local.getFullYear()
  const month = String(local.getMonth() + 1).padStart(2, '0')
  const day = String(local.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function createWeeklyPlanStore(getBackend: () => MealsBackend = getMealsBackend) {
  let activeFamilyId = $state<string | null>(null)
  let weekStartDate = $state<string>(getMondayIso())
  let plan = $state.raw<WeeklyPlanDoc | null>(null)
  let loading = $state<boolean>(false)
  let error = $state<string | null>(null)

  const meals = $derived<PlannedMeal[]>(plan?.meals ?? [])

  let unsubPlan: Unsubscribe | null = null
  let mutationChain: Promise<void> = Promise.resolve()
  let pendingMutations = 0
  let latestMeals: PlannedMeal[] | null = null
  let mutationEpoch = 0

  function clearListener() {
    unsubPlan?.()
    unsubPlan = null
  }

  function resetQueueState() {
    mutationEpoch += 1
    pendingMutations = 0
    latestMeals = null
  }

  function subscribe() {
    clearListener()
    resetQueueState()
    error = null
    plan = null

    if (!activeFamilyId) {
      loading = false
      return
    }

    loading = true
    unsubPlan = getBackend().subscribeWeeklyPlan(
      activeFamilyId,
      weekStartDate,
      (doc) => {
        plan = doc
        loading = false
        if (pendingMutations === 0) {
          latestMeals = null
        }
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
      (familyId === null || unsubPlan !== null)
    ) {
      return
    }
    activeFamilyId = familyId
    weekStartDate = nextWeek
    subscribe()
  }

  function reset() {
    clearListener()
    resetQueueState()
    activeFamilyId = null
    weekStartDate = getMondayIso()
    plan = null
    loading = false
    error = null
  }

  function setWeek(isoMonday: string) {
    if (!isValidWeekId(isoMonday)) {
      throw new Error(`Expected Monday ISO date (YYYY-MM-DD), got: ${isoMonday}`)
    }
    if (isoMonday === weekStartDate && (activeFamilyId === null || unsubPlan !== null)) return
    weekStartDate = isoMonday
    subscribe()
  }

  /**
   * Serializes mutations against an optimistic in-flight queue so rapid consecutive
   * taps (e.g. Meal A then Meal B before `saveWeeklyPlan` or `onSnapshot` returns)
   * compose cleanly instead of reading stale `plan?.meals` and dropping earlier edits.
   */
  function enqueueMutation(
    transform: (current: PlannedMeal[]) => PlannedMeal[] | null,
  ): Promise<PlannedMeal[]> {
    const familyId = activeFamilyId
    const targetWeek = weekStartDate
    if (!familyId) {
      return Promise.reject(new Error('Cannot save weekly plan without an active household.'))
    }

    const epoch = mutationEpoch
    pendingMutations += 1

    const run = async (): Promise<PlannedMeal[]> => {
      try {
        if (
          epoch !== mutationEpoch ||
          activeFamilyId !== familyId ||
          weekStartDate !== targetWeek
        ) {
          return plan?.meals ?? []
        }

        const base = latestMeals ?? plan?.meals ?? []
        const next = transform(base)
        if (next === null) {
          return base
        }

        latestMeals = next
        error = null
        await getBackend().saveWeeklyPlan(familyId, targetWeek, next)
        return next
      } catch (err) {
        if (epoch === mutationEpoch) {
          latestMeals = null
          error = err instanceof Error ? err.message : 'Failed to save weekly plan.'
        }
        throw err
      } finally {
        if (epoch === mutationEpoch) {
          pendingMutations = Math.max(0, pendingMutations - 1)
          if (pendingMutations === 0) {
            latestMeals = null
          }
        }
      }
    }

    const resultPromise = mutationChain.then(run, run)
    mutationChain = resultPromise.then(
      () => undefined,
      () => undefined,
    )
    return resultPromise
  }

  function addMeal(
    recipeId: string,
    day: DayKey | null = null,
    servingsMultiplier = 1,
  ): Promise<PlannedMeal[]> {
    const safeMultiplier =
      Number.isFinite(servingsMultiplier) && servingsMultiplier > 0
        ? Math.min(servingsMultiplier, 100)
        : 1

    return enqueueMutation((current) => {
      const existing = current.find((meal) => meal.recipeId === recipeId)
      if (existing) {
        if (day !== null && existing.day !== day) {
          return current.map((meal) => (meal.recipeId === recipeId ? { ...meal, day } : meal))
        }
        return null
      }
      return [
        ...current,
        {
          recipeId,
          day,
          servingsMultiplier: safeMultiplier,
          isCooked: false,
          addedAt: new Date().toISOString(),
        },
      ]
    })
  }

  function removeMeal(recipeId: string): Promise<PlannedMeal[]> {
    return enqueueMutation((current) => {
      const next = current.filter((meal) => meal.recipeId !== recipeId)
      return next.length === current.length ? null : next
    })
  }

  function setDay(recipeId: string, day: DayKey | null): Promise<PlannedMeal[]> {
    return enqueueMutation((current) => {
      if (!current.some((meal) => meal.recipeId === recipeId)) return null
      return current.map((meal) => (meal.recipeId === recipeId ? { ...meal, day } : meal))
    })
  }

  function setMultiplier(recipeId: string, multiplier: number): Promise<PlannedMeal[]> {
    const safeMultiplier =
      Number.isFinite(multiplier) && multiplier > 0 ? Math.min(multiplier, 100) : 1
    return enqueueMutation((current) => {
      if (!current.some((meal) => meal.recipeId === recipeId)) return null
      return current.map((meal) =>
        meal.recipeId === recipeId ? { ...meal, servingsMultiplier: safeMultiplier } : meal,
      )
    })
  }

  function toggleCooked(recipeId: string): Promise<PlannedMeal[]> {
    return enqueueMutation((current) => {
      if (!current.some((meal) => meal.recipeId === recipeId)) return null
      return current.map((meal) =>
        meal.recipeId === recipeId ? { ...meal, isCooked: !meal.isCooked } : meal,
      )
    })
  }

  return {
    get weekStartDate() {
      return weekStartDate
    },
    get plan() {
      return plan
    },
    get meals() {
      return meals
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
    addMeal,
    removeMeal,
    setDay,
    setMultiplier,
    toggleCooked,
  }
}

export const weeklyPlanStore = createWeeklyPlanStore()
