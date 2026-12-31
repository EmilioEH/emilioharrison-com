import type { NormalizeRecipeInput, RecipeDoc } from '@emilio/culinary'

/** Everything after this is the rest of a web page. The ingredients and steps are always sent whole. */
const MAX_SOURCE_CHARACTERS = 40_000

/**
 * The family's red chile pork tamales: the recipe the new format was first shown with. The first
 * round left them out because their saved text is long.
 */
export function findTamales(all: readonly RecipeDoc[]): RecipeDoc | undefined {
  const score = (recipe: RecipeDoc) => {
    if (!recipe.ingredients?.length || !recipe.steps?.length) return 0
    if (!/\btamal/i.test(recipe.title ?? '')) return 0
    const list = JSON.stringify(recipe.ingredients)
    return (
      1 +
      (/pork/i.test(recipe.title) ? 4 : 0) +
      (/red chil/i.test(recipe.title) ? 2 : 0) +
      (/pork/i.test(list) ? 2 : 0) +
      (/husk/i.test(list) ? 1 : 0)
    )
  }
  return all
    .filter((recipe) => score(recipe) > 0)
    .sort((a, b) => score(b) - score(a) || a.title.localeCompare(b.title) || a.id.localeCompare(b.id))[0]
}

/**
 * Adds "finely chopped" and the like, which are saved apart from the printed line. Every AI gets the
 * tamales this way. The other recipes stay exactly as they were in the first round.
 */
export function withStateWords(input: NormalizeRecipeInput, recipe: RecipeDoc): NormalizeRecipeInput {
  const saved = (recipe.ingredients ?? []).filter((item) => item.name?.trim() || item.original?.trim())
  const ingredients = input.ingredients?.map((item, index) => {
    const line = item.original || `${item.amount ?? ''} ${item.name}`.trim()
    const prep = saved.length === input.ingredients?.length ? saved[index].prep?.trim() : undefined
    const isSaid = !prep || line.toLowerCase().includes(prep.toLowerCase())
    return { ...item, original: isSaid ? line : `${line}, ${prep}` }
  })
  return {
    ...input,
    ...(ingredients ? { ingredients } : {}),
    ...(input.sourceText ? { sourceText: input.sourceText.slice(0, MAX_SOURCE_CHARACTERS) } : {}),
  }
}
