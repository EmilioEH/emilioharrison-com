/** Canonical store-walk aisle order for `apps/meals`. */
export const DEFAULT_AISLE_ORDER: readonly string[] = [
  'Produce',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Bakery',
  'Pantry',
  'Frozen',
  'Household',
  'Other',
]

const STORED_CATEGORY_TO_AISLE: Record<string, string> = {
  produce: 'Produce',
  herb: 'Produce',
  herbs: 'Produce',
  vegetable: 'Produce',
  vegetables: 'Produce',
  fruit: 'Produce',
  fruits: 'Produce',
  garnish: 'Produce',

  meat: 'Meat & Seafood',
  'meat & seafood': 'Meat & Seafood',
  seafood: 'Meat & Seafood',
  'deli & prepared': 'Meat & Seafood',
  protein: 'Meat & Seafood',
  proteins: 'Meat & Seafood',
  poultry: 'Meat & Seafood',
  beef: 'Meat & Seafood',
  pork: 'Meat & Seafood',
  fish: 'Meat & Seafood',

  dairy: 'Dairy & Eggs',
  'dairy & eggs': 'Dairy & Eggs',
  cheese: 'Dairy & Eggs',
  eggs: 'Dairy & Eggs',

  bakery: 'Bakery',
  'bakery & bread': 'Bakery',
  bread: 'Bakery',

  frozen: 'Frozen',
  'frozen foods': 'Frozen',

  pantry: 'Pantry',
  spices: 'Pantry',
  spice: 'Pantry',
  seasoning: 'Pantry',
  seasonings: 'Pantry',
  'baking & spices': 'Pantry',
  'pantry & condiments': 'Pantry',
  'canned & dry goods': 'Pantry',
  'breakfast & cereal': 'Pantry',
  snacks: 'Pantry',
  liquid: 'Pantry',
  liquids: 'Pantry',
  fat: 'Pantry',
  fats: 'Pantry',
  oil: 'Pantry',
  oils: 'Pantry',
  condiment: 'Pantry',
  condiments: 'Pantry',
  sauce: 'Pantry',
  sauces: 'Pantry',
  grain: 'Pantry',
  grains: 'Pantry',
  baking: 'Pantry',
  canned: 'Pantry',

  household: 'Household',
  'paper & household': 'Household',
  cleaning: 'Household',
  'personal care': 'Household',

  other: 'Other',
  'beer & wine': 'Other',
  beverages: 'Other',
  pet: 'Other',
  baby: 'Other',
  'health & pharmacy': 'Other',
}

/**
 * Conservative keyword classifier ordered narrowly first (ported from `apps/recipes/src/lib/grocery-utils.ts`
 * plus Household items). Narrow phrases beat broad nouns: "chicken broth" -> Pantry, "corn tortillas" -> Bakery,
 * "black pepper" -> Pantry, "bell pepper" -> Produce.
 */
const AISLE_KEYWORDS: ReadonlyArray<readonly [RegExp, string]> = [
  [/\b(broth|stock|bouillon)\b/i, 'Pantry'],
  [
    /\b(paper towels?|toilet paper|dish soap|laundry detergent|parchment paper|wax paper|aluminum foil|tin foil|plastic wrap|trash bags?|sponges?|napkins?|ziploc)\b/i,
    'Household',
  ],
  [
    /\b(chicken|beef|pork|steak|bacon|sausage|turkey|lamb|shrimp|salmon|cod|fish|tuna|halibut|crab|lobster|scallops?|tofu)\b/i,
    'Meat & Seafood',
  ],
  [
    /\b(milk|cream|butter|cheese|yogurt|yoghurt|eggs?|buttermilk|parmesan|mozzarella|cheddar|feta|ricotta)\b/i,
    'Dairy & Eggs',
  ],
  [/\b(bread|tortillas?|buns?|rolls?|baguette|pita|naan|bagels?)\b/i, 'Bakery'],
  [/\b(frozen|ice cream)\b/i, 'Frozen'],
  [
    /\b(salt|black pepper|white pepper|peppercorns?|paprika|cumin|coriander|cinnamon|oregano|chili powder|turmeric|nutmeg|cayenne|garlic powder|onion powder|seasoning|spices?)\b/i,
    'Pantry',
  ],
  [
    /\b(onions?|garlic|ginger|peppers?|tomato(?:es)?|potato(?:es)?|carrots?|celery|lemons?|limes?|cilantro|parsley|basil|thyme|spinach|lettuce|cabbage|broccoli|cauliflower|mushrooms?|avocados?|apples?|scallions?|shallots?|herbs?|corn|cucumbers?|zucchini|peas|arugula|kale)\b/i,
    'Produce',
  ],
  [
    /\b(oil|vinegar|flour|sugar|rice|pasta|beans?|chickpeas?|lentils?|sauce|paste|honey|syrup|canned|powder|extract|water|broth|oats)\b/i,
    'Pantry',
  ],
]

/** Maps an ingredient name and optional stored category onto a canonical aisle name. */
export function classifyAisle(name: string, storedCategory?: string): string {
  const categoryKey = String(storedCategory ?? '').trim().toLowerCase()
  if (categoryKey) {
    const mapped = STORED_CATEGORY_TO_AISLE[categoryKey]
    if (mapped && mapped !== 'Other') return mapped
  }

  const text = String(name ?? '')
  for (const [pattern, aisle] of AISLE_KEYWORDS) {
    if (pattern.test(text)) return aisle
  }

  return 'Other'
}
