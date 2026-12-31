import { isCookingFormat, type RecipeDoc } from '@emilio/culinary'

export const TAMALE_FIELDS = ['title', 'ingredients', 'steps', 'cookingLayout', 'normalizedAt'] as const

/**
 * The recipe the family tried the new format on. The first test looked for "pork tamales" in the
 * title and left out long texts, and missed it. This one takes any tamale recipe, best match first.
 */
export function findTamales(all: readonly RecipeDoc[]): RecipeDoc[] {
  const score = (recipe: RecipeDoc) => {
    const foods = JSON.stringify(recipe.ingredients ?? []).toLowerCase()
    const isTamale = /tamal/i.test(recipe.title ?? '') || (/\bmasa\b/.test(foods) && /\b(?:corn )?husks?\b/.test(foods))
    if (!isTamale) return 0
    return (
      1 +
      (isCookingFormat(recipe.cookingLayout) ? 8 : 0) +
      (/tamal/i.test(recipe.title ?? '') ? 4 : 0) +
      (/\bpork\b/i.test(recipe.title ?? '') || /\bpork\b/.test(foods) ? 2 : 0)
    )
  }
  return all
    .filter((recipe) => score(recipe) > 0)
    .sort(
      (a, b) =>
        score(b) - score(a) ||
        String(b.normalizedAt ?? '').localeCompare(String(a.normalizedAt ?? '')) ||
        a.id.localeCompare(b.id),
    )
}
