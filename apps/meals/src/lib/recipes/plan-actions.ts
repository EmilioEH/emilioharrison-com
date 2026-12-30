import type { PlannedMeal } from '@emilio/culinary'
import { groceryListStore } from '$lib/stores/grocery-list.svelte'
import { householdStore } from '$lib/stores/household.svelte'
import { weeklyPlanStore } from '$lib/stores/weekly-plan.svelte'

/** Saves a change to the week, then updates that same week's shopping list in the background. */
export async function changePlan(change: () => Promise<PlannedMeal[]>): Promise<PlannedMeal[]> {
  const week = weeklyPlanStore.weekStartDate
  const meals = await change()
  // Shop catches up by itself when it's opened, so a failed update here isn't worth a message.
  groceryListStore.syncFromPlan(meals, householdStore.pantryStaples, week).catch(() => {})
  return meals
}

export function togglePlanned(recipeId: string, multiplier = 1): Promise<PlannedMeal[]> {
  const planned = weeklyPlanStore.meals.some((meal) => meal.recipeId === recipeId)
  return changePlan(() =>
    planned
      ? weeklyPlanStore.removeMeal(recipeId)
      : weeklyPlanStore.addMeal(recipeId, null, multiplier),
  )
}
