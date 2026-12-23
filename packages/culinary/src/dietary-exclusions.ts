import { ingredientKey } from './ingredient-names'
import type { DietaryCategory } from './types'

export const DIETARY_CATEGORIES: readonly DietaryCategory[] = [
  {
    id: 'dairy',
    label: 'Dairy',
    keywords: [
      'milk',
      'butter',
      'cream',
      'cheese',
      'parmesan',
      'mozzarella',
      'cheddar',
      'feta',
      'ricotta',
      'yogurt',
      'yoghurt',
      'buttermilk',
      'ghee',
      'whey',
      'mascarpone',
      'sour cream',
      'half and half',
      'heavy cream',
      'cream cheese',
    ],
  },
  {
    id: 'gluten',
    label: 'Gluten',
    keywords: [
      'flour',
      'wheat',
      'barley',
      'rye',
      'pasta',
      'noodle',
      'spaghetti',
      'penne',
      'bread',
      'breadcrumb',
      'panko',
      'crouton',
      'tortilla',
      'couscous',
      'farro',
      'seitan',
      'soy sauce',
      'teriyaki',
      'malt',
      'beer',
      'pita',
      'naan',
      'baguette',
      'bun',
      'roll',
    ],
  },
  {
    id: 'tree-nuts',
    label: 'Tree Nuts',
    keywords: [
      'almond',
      'walnut',
      'pecan',
      'cashew',
      'pistachio',
      'hazelnut',
      'macadamia',
      'pine nut',
      'brazil nut',
      'chestnut',
      'marzipan',
      'praline',
    ],
  },
  {
    id: 'peanuts',
    label: 'Peanuts',
    keywords: ['peanut', 'peanut butter', 'peanut oil'],
  },
  {
    id: 'shellfish',
    label: 'Shellfish',
    keywords: [
      'shrimp',
      'prawn',
      'crab',
      'lobster',
      'scallop',
      'clam',
      'mussel',
      'oyster',
      'crayfish',
      'crawfish',
      'calamari',
      'squid',
    ],
  },
  {
    id: 'fish',
    label: 'Fish',
    keywords: [
      'salmon',
      'tuna',
      'cod',
      'halibut',
      'trout',
      'tilapia',
      'mackerel',
      'sardine',
      'anchovy',
      'fish sauce',
      'worcestershire',
      'bass',
      'snapper',
      'mahi',
      'haddock',
      'fish',
    ],
  },
  {
    id: 'eggs',
    label: 'Eggs',
    keywords: ['egg', 'egg yolk', 'egg white', 'mayonnaise', 'mayo', 'aioli', 'meringue'],
  },
  {
    id: 'soy',
    label: 'Soy',
    keywords: ['soy', 'soy sauce', 'tamari', 'tofu', 'tempeh', 'edamame', 'miso', 'soybean', 'hoisin', 'teriyaki'],
  },
  {
    id: 'pork',
    label: 'Pork',
    keywords: [
      'pork',
      'bacon',
      'ham',
      'prosciutto',
      'pancetta',
      'guanciale',
      'sausage',
      'chorizo',
      'salami',
      'pepperoni',
      'lard',
      'carnitas',
    ],
  },
  {
    id: 'red-meat',
    label: 'Red Meat',
    keywords: [
      'beef',
      'steak',
      'brisket',
      'chuck',
      'sirloin',
      'ribeye',
      'short rib',
      'lamb',
      'venison',
      'bison',
      'veal',
      'goat',
      'pork',
      'bacon',
      'ham',
      'prosciutto',
      'pancetta',
    ],
  },
]

const NON_DAIRY_BUTTERS = /\b(peanut|almond|cashew|sunflower|apple|cocoa|shea)\s+butter\b/i

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function matchesKeyword(haystack: string, keyword: string, ignoreFreeNegation = false): boolean {
  if (!haystack || !keyword) return false
  const kwKey = ingredientKey(keyword)
  if (!kwKey) return false
  let target = haystack
  if (ignoreFreeNegation) {
    target = target.replace(
      new RegExp(`\\b${escapeRegExp(kwKey)}s?(?:-|\\s+)free\\b`, 'gi'),
      ' ',
    )
  }
  if (kwKey === 'butter' && NON_DAIRY_BUTTERS.test(target)) {
    target = target.replace(NON_DAIRY_BUTTERS, ' ')
  }
  return new RegExp(`\\b${escapeRegExp(kwKey)}\\b`, 'i').test(target)
}

/**
 * Returns the deduplicated list of household exclusions matched by a recipe's ingredients,
 * tags, or pre-tagged allergens. Supports both curated `DIETARY_CATEGORIES` labels/ids and
 * arbitrary custom ingredient keywords (e.g. `cilantro`).
 */
export function matchDietaryExclusions(
  ingredientNames: readonly string[],
  tags: readonly string[],
  exclusions: readonly string[],
  allergens: readonly string[] = [],
): string[] {
  if (exclusions.length === 0) return []

  const normalizedIngredients = ingredientNames.map((n) => ingredientKey(n)).filter(Boolean)
  const normalizedTags = tags.map((t) => t.toLowerCase().trim()).filter(Boolean)
  const normalizedAllergens = allergens.map((a) => a.toLowerCase().trim()).filter(Boolean)

  const matched: string[] = []
  const seen = new Set<string>()

  for (const rawExclusion of exclusions) {
    const exclusion = rawExclusion.trim()
    if (!exclusion) continue
    const lookup = exclusion.toLowerCase()
    if (seen.has(lookup)) continue

    const category = DIETARY_CATEGORIES.find(
      (c) => c.id.toLowerCase() === lookup || c.label.toLowerCase() === lookup,
    )
    const keywords = category ? category.keywords : [exclusion]

    const hitAllergen = normalizedAllergens.some(
      (a) => a === lookup || (category ? a === category.id.toLowerCase() : false),
    )
    const hitTag = normalizedTags.some((tag) => {
      if (category) {
        if (tag === lookup || tag === category.id.toLowerCase()) return true
        return keywords.some((kw) => matchesKeyword(tag, kw, true))
      }
      return matchesKeyword(tag, exclusion, true)
    })
    const hitIngredient = normalizedIngredients.some((ing) =>
      keywords.some((kw) => matchesKeyword(ing, kw)),
    )

    if (hitAllergen || hitTag || hitIngredient) {
      seen.add(lookup)
      matched.push(exclusion)
    }
  }

  return matched
}
