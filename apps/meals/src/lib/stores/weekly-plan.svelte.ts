import type { DayKey, PlannedMeal, WeeklyPlanDoc } from '@emilio/culinary'
import { getMealsBackend, isValidWeekId, type Unsubscribe } from '$lib/firebase/client'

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

let activeFamilyId = $state<string | null>(null)
let weekStartDate = $state<string>(getMondayIso())
let plan = $state<WeeklyPlanDoc | null>(null)
let loading = $state<boolean>(false)
let error = $state<string | null>(null)

const meals = $derived<PlannedMeal[]>(plan?.meals ?? [])

let unsubPlan: Unsubscribe | null = null

function clearListener() {
  unsubPlan?.()
  unsubPlan = null
}

function subscribe() {
  clearListener()
  error = null
  plan = null

  if (!activeFamilyId) {
    loading = false
    return
  }

  loading = true
  unsubPlan = getMealsBackend().subscribeWeeklyPlan(
    activeFamilyId,
    weekStartDate,
    (doc) => {
      plan = doc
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

async function persistMeals(nextMeals: PlannedMeal[]): Promise<PlannedMeal[]> {
  if (!activeFamilyId) {
    throw new Error('Cannot save weekly plan without an active household.')
  }
  error = null
  try {
    await getMealsBackend().saveWeeklyPlan(activeFamilyId, weekStartDate, nextMeals)
    return nextMeals
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to save weekly plan.'
    throw err
  }
}

async function addMeal(
  recipeId: string,
  day: DayKey | null = null,
  servingsMultiplier = 1,
): Promise<PlannedMeal[]> {
  const current = plan?.meals ?? []
  const existing = current.find((meal) => meal.recipeId === recipeId)
  if (existing) {
    if (day !== null && existing.day !== day) {
      return setDay(recipeId, day)
    }
    return current
  }
  const safeMultiplier =
    Number.isFinite(servingsMultiplier) && servingsMultiplier > 0
      ? Math.min(servingsMultiplier, 100)
      : 1
  const next: PlannedMeal[] = [
    ...current,
    {
      recipeId,
      day,
      servingsMultiplier: safeMultiplier,
      isCooked: false,
      addedAt: new Date().toISOString(),
    },
  ]
  return persistMeals(next)
}

async function removeMeal(recipeId: string): Promise<PlannedMeal[]> {
  const current = plan?.meals ?? []
  const next = current.filter((meal) => meal.recipeId !== recipeId)
  if (next.length === current.length) return current
  return persistMeals(next)
}

async function setDay(recipeId: string, day: DayKey | null): Promise<PlannedMeal[]> {
  const current = plan?.meals ?? []
  if (!current.some((meal) => meal.recipeId === recipeId)) return current
  const next = current.map((meal) => (meal.recipeId === recipeId ? { ...meal, day } : meal))
  return persistMeals(next)
}

async function setMultiplier(recipeId: string, multiplier: number): Promise<PlannedMeal[]> {
  const current = plan?.meals ?? []
  if (!current.some((meal) => meal.recipeId === recipeId)) return current
  const safeMultiplier =
    Number.isFinite(multiplier) && multiplier > 0 ? Math.min(multiplier, 100) : 1
  const next = current.map((meal) =>
    meal.recipeId === recipeId ? { ...meal, servingsMultiplier: safeMultiplier } : meal,
  )
  return persistMeals(next)
}

async function toggleCooked(recipeId: string): Promise<PlannedMeal[]> {
  const current = plan?.meals ?? []
  if (!current.some((meal) => meal.recipeId === recipeId)) return current
  const next = current.map((meal) =>
    meal.recipeId === recipeId ? { ...meal, isCooked: !meal.isCooked } : meal,
  )
  return persistMeals(next)
}

export const weeklyPlanStore = {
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
