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

const UNIVERSAL_QUALIFIERS: readonly string[] = ['organic']

const SAFE_STAPLE_QUALIFIERS: Readonly<Record<string, readonly string[]>> = {
  salt: [
    'kosher',
    'sea',
    'table',
    'flaky',
    'flake',
    'maldon',
    'fine',
    'coarse',
    'iodized',
    'pink',
    'himalayan',
    'celtic',
    'fleur de sel',
    'finishing',
    'pickling',
  ],
  'kosher salt': ['coarse', 'fine', 'diamond crystal', 'morton'],
  'sea salt': ['flaky', 'flake', 'fine', 'coarse', 'maldon', 'fleur de sel', 'grey', 'gray'],
  'table salt': ['iodized', 'fine', 'plain'],
  pepper: ['black', 'cracked', 'ground', 'whole', 'coarse', 'fine', 'tellicherry', 'lampong'],
  'black pepper': ['cracked', 'ground', 'whole', 'coarse', 'fine', 'tellicherry', 'lampong'],
  'olive oil': [
    'extra virgin',
    'extra light',
    'virgin',
    'pure',
    'light',
    'cold pressed',
    'first cold pressed',
    'unfiltered',
    'refined',
    'evoo',
    'robust',
    'mild',
    'classic',
    'regular',
  ],
  'vegetable oil': ['neutral', 'pure', 'light', 'refined'],
  'canola oil': ['neutral', 'pure', 'light', 'refined', 'expeller pressed'],
  'sesame oil': ['toasted', 'dark', 'light', 'roasted', 'pure', 'untoasted'],
  oil: ['olive', 'extra virgin olive', 'vegetable', 'canola', 'neutral', 'cooking'],
  butter: [
    'unsalted',
    'salted',
    'sweet cream',
    'cultured',
    'european',
    'european style',
    'irish',
    'grass fed',
    'whipped',
    'stick',
    'clarified',
  ],
  garlic: ['raw', 'whole'],
  'garlic powder': ['granulated', 'fine'],
  onion: ['yellow', 'white', 'brown', 'spanish'],
  flour: [
    'all purpose',
    'ap',
    'unbleached all purpose',
    'bleached all purpose',
    'unbleached',
    'bleached',
    'plain',
    'white',
  ],
  'all purpose flour': ['unbleached', 'bleached', 'enriched', 'sifted'],
  sugar: ['granulated', 'white', 'cane', 'raw', 'superfine', 'caster', 'fine', 'regular', 'table'],
  'brown sugar': ['light', 'dark', 'golden', 'soft'],
  'soy sauce': [
    'low sodium',
    'reduced sodium',
    'less sodium',
    'light',
    'dark',
    'regular',
    'naturally brewed',
    'gluten free',
  ],
  'white vinegar': ['distilled', 'plain', 'regular'],
  'apple cider vinegar': ['raw', 'unfiltered'],
  'balsamic vinegar': ['aged', 'regular', 'modena'],
  'rice vinegar': ['unseasoned', 'seasoned', 'plain', 'white'],
  honey: ['raw', 'wildflower', 'clover', 'local', 'pure', 'runny', 'liquid', 'clear', 'golden'],
  'dijon mustard': ['smooth', 'creamy', 'whole grain', 'french'],
  'vanilla extract': ['pure', 'natural', 'madagascar', 'mexican'],
  paprika: ['sweet', 'hungarian', 'regular', 'ground'],
  'smoked paprika': ['sweet', 'hot', 'spanish', 'ground'],
  'ground cumin': ['toasted'],
  cumin: ['ground', 'whole', 'toasted'],
  'chili powder': ['mild', 'regular'],
  'red pepper flake': ['crushed', 'dried', 'hot'],
  cinnamon: ['ground', 'ceylon', 'saigon', 'cassia', 'sweet'],
  'bay leaf': ['dried', 'whole', 'turkish', 'california'],
  water: [
    'warm',
    'cold',
    'hot',
    'cool',
    'filtered',
    'ice',
    'boiling',
    'lukewarm',
    'tap',
    'room temp',
    'distilled',
  ],
  potato: ['russet', 'yukon gold', 'gold', 'white', 'idaho'],
}

function hasAllowedQualifiers(prefix: string, stapleKey: string): boolean {
  const allowed = [
    ...UNIVERSAL_QUALIFIERS,
    ...(SAFE_STAPLE_QUALIFIERS[stapleKey] ?? []),
  ].sort((a, b) => b.length - a.length)

  let remaining = prefix.trim()
  while (remaining.length > 0) {
    let matched = false
    for (const qualifier of allowed) {
      if (remaining === qualifier) {
        return true
      }
      if (remaining.startsWith(`${qualifier} `)) {
        remaining = remaining.slice(qualifier.length + 1).trim()
        matched = true
        break
      }
    }
    if (!matched) return false
  }
  return true
}

/**
 * Returns true when an ingredient name matches an active household pantry staple.
 * Matches exact normalized keys and explicit safe culinary qualifier prefixes
 * (e.g. `extra virgin olive oil` matches `olive oil`, `yellow onions` matches `onion`)
 * while rejecting unrelated compound ingredients (e.g. `peanut butter`, `red onion`,
 * `black garlic`, `sweet potato`).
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
    if (target === stapleKey) return true
    if (target.endsWith(` ${stapleKey}`)) {
      const prefix = target.slice(0, -(stapleKey.length + 1))
      if (hasAllowedQualifiers(prefix, stapleKey)) {
        return true
      }
    }
  }

  return false
}
