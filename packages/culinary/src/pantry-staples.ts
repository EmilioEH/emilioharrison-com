import { ingredientKey } from './ingredient-names'

/** Default household pantry staples seeded on new households and editable in Settings. */
export const DEFAULT_PANTRY_STAPLES: readonly string[] = [
  'salt',
  'kosher salt',
  'table salt',
  'sea salt',
  'black pepper',
  'olive oil',
  'vegetable oil',
  'canola oil',
  'sesame oil',
  'butter',
  'garlic',
  'garlic powder',
  'onion',
  'onion powder',
  'all-purpose flour',
  'sugar',
  'brown sugar',
  'baking powder',
  'baking soda',
  'soy sauce',
  'white vinegar',
  'apple cider vinegar',
  'balsamic vinegar',
  'rice vinegar',
  'honey',
  'dijon mustard',
  'vanilla extract',
  'cornstarch',
  'dried oregano',
  'paprika',
  'smoked paprika',
  'ground cumin',
  'chili powder',
  'red pepper flakes',
  'cinnamon',
  'bay leaf',
  'water',
]

/**
 * Returns true when an ingredient name matches an active household pantry staple.
 * Matches exact normalized keys and qualifier-prefixed suffixes (e.g. `extra virgin olive oil`
 * matches `olive oil`, `yellow onions` matches `onion`).
 */
export function isPantryStapleItem(
  name: string,
  householdStaples: readonly string[],
): boolean {
  const target = ingredientKey(name)
  if (!target) return false

  for (const staple of householdStaples) {
    const stapleKey = ingredientKey(staple)
    if (!stapleKey) continue
    if (target === stapleKey || target.endsWith(` ${stapleKey}`)) {
      return true
    }
  }

  return false
}
