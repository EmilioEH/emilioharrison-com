import type { DayKey, PlannedMeal, WeeklyPlanDoc } from '@emilio/culinary'
import {
  getMealsBackend,
  isValidWeekId,
  type MealsBackend,
  type PlanChange,
  type Unsubscribe,
} from '$lib/firebase/client'

const PLAN_UNREACHABLE_MESSAGE =
  "Can't reach your meal plan yet. It will show up here as soon as there's a signal."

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
  let mutationEpoch = 0

  function clearListener() {
    unsubPlan?.()
    unsubPlan = null
  }

  function resetQueueState() {
    mutationEpoch += 1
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
      (doc, meta) => {
        if (!doc && meta?.confirmed === false) {
          // With no signal the database answers "nothing here". That isn't an empty week.
          error = PLAN_UNREACHABLE_MESSAGE
          return
        }
        plan = doc
        loading = false
        error = null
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
   * Runs plan changes one at a time, in the order they were tapped. Each change is applied to the
   * week as it is saved on the server, never to this phone's copy, which may be old or not loaded
   * yet. The result is shown straight away instead of waiting for the next live update.
   */
  function enqueueMutation(change: PlanChange): Promise<PlannedMeal[]> {
    const familyId = activeFamilyId
    const targetWeek = weekStartDate
    if (!familyId) {
      return Promise.reject(new Error('Cannot save weekly plan without an active household.'))
    }

    const epoch = mutationEpoch
    const isCurrent = () =>
      epoch === mutationEpoch && activeFamilyId === familyId && weekStartDate === targetWeek

    const run = async (): Promise<PlannedMeal[]> => {
      if (!isCurrent()) return plan?.meals ?? []
      try {
        const saved = await getBackend().updateWeeklyPlan(familyId, targetWeek, change)
        if (isCurrent()) {
          plan = {
            weekStartDate: targetWeek,
            updatedAt: plan?.updatedAt ?? new Date().toISOString(),
            meals: saved,
          }
          loading = false
          error = null
        }
        return saved
      } catch (err) {
        if (isCurrent()) {
          error = err instanceof Error ? err.message : 'Failed to save weekly plan.'
        }
        throw err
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
    // Save what the person asked for on screen, so two phones ticking the same meal agree.
    const shown = meals.find((meal) => meal.recipeId === recipeId)
    return enqueueMutation((current) => {
      const stored = current.find((meal) => meal.recipeId === recipeId)
      if (!stored) return null
      const isCooked = !(shown ?? stored).isCooked
      if (stored.isCooked === isCooked) return null
      return current.map((meal) => (meal.recipeId === recipeId ? { ...meal, isCooked } : meal))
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
