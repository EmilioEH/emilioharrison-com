import type { NormalizeRecipeInput, RecipeDoc } from '@emilio/culinary'
import { canBeTested, suggestRecipes } from '../model-test/pick'

/** Kinds of recipes that are hard in different ways. The strong AI only does the ones marked. */
const WANTED: ReadonlyArray<{ title: RegExp; withStrong: boolean }> = [
  { title: /\bpork tamales?\b/i, withStrong: true },
  { title: /\bhalibut\b.*\bpotato/i, withStrong: true },
  { title: /\bscallops?\b/i, withStrong: true },
  { title: /\bmini meatloa/i, withStrong: false },
  { title: /\brosemary chicken\b/i, withStrong: false },
]

export interface Picked {
  recipe: RecipeDoc
  withStrong: boolean
}

/** The wanted ones when they are there, and otherwise recipes that differ from each other. */
export function pickRecipes(all: readonly RecipeDoc[]): Picked[] {
  const usable = all
    .filter(canBeTested)
    .sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id))
  const taken = new Set<string>()
  const spare = suggestRecipes(usable).flatMap((pick) => usable.find((recipe) => recipe.id === pick.id) ?? [])
  const wanted = WANTED.map(({ title }) => {
    const found = usable.find((recipe) => title.test(recipe.title) && !taken.has(recipe.id))
    if (found) taken.add(found.id)
    return found
  })
  return WANTED.flatMap(({ withStrong }, index): Picked[] => {
    const recipe = wanted[index] ?? spare.find((other) => !taken.has(other.id))
    if (!recipe) return []
    taken.add(recipe.id)
    return [{ recipe, withStrong }]
  })
}

/**
 * Made up for this test, with everything that went wrong on real recipes: divided salt, prep hidden
 * in the ingredient list, a short wait that fits in a long one, amounts for a bigger batch, storage
 * notes with times of their own, and no total time.
 */
export const MADE_UP: NormalizeRecipeInput = {
  title: 'Sunday Beef with Quick Onions and Rice',
  servings: 6,
  ingredients: [
    '3 lb beef chuck, trimmed and cut into 2-inch chunks',
    '3 tsp kosher salt, divided (2 tsp for the beef, 1 tsp for the onions)',
    '2 tbsp olive oil',
    '4 cloves garlic, smashed',
    '1 cup red wine',
    '3 cups beef broth',
    '2 bay leaves',
    '2 red onions, thinly sliced',
    '½ cup red wine vinegar',
    '1 tbsp sugar',
    '2 cups long-grain rice, rinsed',
    '¼ cup chopped fresh parsley, for serving',
  ].map((original) => ({ name: original, original })),
  steps: [
    'Heat the oven to 325°F. Pat the beef dry and season it with 2 tsp of the salt.',
    'Heat the oil in a Dutch oven over medium-high heat. Brown the beef in batches, about 8 minutes per batch, and move it to a plate.',
    'Add the garlic to the pot and stir for 30 seconds. Pour in the wine and scrape up the browned bits.',
    'Return the beef, add the broth and bay leaves, and bring to a simmer. Cover and braise in the oven for 2½ hours, until the beef falls apart.',
    'Toss the onions with the vinegar, sugar and remaining 1 tsp salt. Let them sit for 1 hour, until bright pink.',
    'Cook the rice in 3½ cups simmering water, covered, for 18 minutes. Let it stand, covered, for 5 minutes.',
    'Discard the bay leaves and shred the beef into the sauce. Serve over the rice with the onions and parsley.',
  ],
  sourceText: `Sunday Beef with Quick Onions and Rice
Serves 6

Don't rush the browning: it gives the sauce its color.

For a crowd of 12: 6 lb beef chuck, 6 cups beef broth, 4 cups rice.
Storage: the beef keeps 4 days in the fridge. Reheat in the microwave for 3 minutes.`,
}
