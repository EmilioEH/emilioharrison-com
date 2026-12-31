import type { RecipeDoc } from '@emilio/culinary'
import type { RecipePick } from '$lib/model-test/types'

export const PICK_COUNT = 5
/** Longer texts are mostly whole web pages, and would make the test cost more than it says. */
export const MAX_SOURCE_CHARACTERS = 12_000

export const PICK_FIELDS = ['title', 'ingredients', 'ingredientGroups', 'steps', 'sourceText'] as const

const lengthOf = (recipe: RecipeDoc) =>
  (recipe.sourceText ?? '').length + JSON.stringify([recipe.ingredients, recipe.steps]).length

export function canBeTested(recipe: RecipeDoc): boolean {
  return Boolean(
    recipe.title?.trim() &&
      (recipe.ingredients?.length ?? 0) >= 3 &&
      (recipe.steps?.length ?? 0) >= 2 &&
      lengthOf(recipe) <= MAX_SOURCE_CHARACTERS * 2 &&
      (recipe.sourceText ?? '').length <= MAX_SOURCE_CHARACTERS,
  )
}

const timesIn = (recipe: RecipeDoc) =>
  ((recipe.steps ?? []).join(' ').match(/\d+\s*(?:minutes?|mins?|hours?|hrs?|seconds?|°|degrees)/gi) ?? [])
    .length

/** Suggests recipes that differ from each other. The person can swap any of them. */
export function suggestRecipes(all: readonly RecipeDoc[]): RecipePick[] {
  const left = all
    .filter(canBeTested)
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  const picks: RecipePick[] = []
  const take = (why: string, score: (recipe: RecipeDoc) => number) => {
    if (picks.length >= PICK_COUNT) return
    let best: RecipeDoc | null = null
    let bestScore = 0
    for (const recipe of left) {
      if (picks.some((pick) => pick.id === recipe.id || pick.title === recipe.title.trim())) continue
      const value = score(recipe)
      if (value > bestScore) [best, bestScore] = [recipe, value]
    }
    if (best) picks.push({ id: best.id, title: best.title.trim(), why })
  }
  const size = (recipe: RecipeDoc) => recipe.ingredients?.length ?? 0

  const tamales = (recipe: RecipeDoc) => (/tamale/i.test(recipe.title) ? 1 + lengthOf(recipe) : 0)
  take('Hard: one of your tamale recipes', tamales)
  take('Hard: one of your tamale recipes', tamales)
  take('Long, with several parts', (r) => ((r.ingredientGroups?.length ?? 0) > 1 ? size(r) : 0))
  take('Short and simple', (r) => (size(r) >= 4 ? 1 / size(r) : 0))
  take('Lots of times and temperatures', timesIn)
  take('An everyday length', (r) => 1 / (1 + Math.abs(size(r) - 10)))
  while (picks.length < PICK_COUNT) {
    const before = picks.length
    take('One more from your list', () => 1)
    if (picks.length === before) break
  }
  return picks
}
