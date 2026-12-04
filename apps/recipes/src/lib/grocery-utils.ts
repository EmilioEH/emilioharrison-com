import type { Ingredient, Recipe, ShoppableIngredient } from './types'
import { normalizeCategory } from './grocery-logic'
import { ingredientKey } from './ingredient-names'
import { normalizeUnit, unitLabel } from './units'

/** Fixed grocery category display order (store-walk order). */
export const CATEGORY_ORDER = [
  'Produce',
  'Meat',
  'Dairy',
  'Bakery',
  'Frozen',
  'Pantry',
  'Spices',
  'Other',
]

/**
 * Maps recipes into `ShoppableIngredient` rows for the "Raw" grocery view — same shape
 * `GroceryList.tsx` already knows how to render (category header, checkbox row, source tag),
 * but with no cross-recipe combining: each ingredient line becomes its own row. Passed to
 * `<GroceryList mergeIngredients={false} .../>` so Raw shares Smart's exact visual/interactive
 * treatment, just uncombined (see WeekWorkspace.tsx).
 *
 * Uses each recipe's already-stored `structuredIngredients` fields (amount/unit/name/category —
 * computed once at import/enhancement time, not a live call) when present, since those are
 * already split the same way Smart's rows display (number + unit + name). Falls back to the
 * basic `ingredients` field — a free-text amount that can't be cleanly split into number+unit
 * without real parsing — shown in the unit slot as-is instead.
 */
/** Verbs that mark a parenthetical as prep instructions rather than a shopping detail. Size and
 * weight parentheticals ("(15-ounce)", "(approx. 800g)") are what you actually shop by, so they
 * stay; "(rinsed, drained and patted dry)" is cooking, and only makes the row harder to scan. */
const PREP_PARENTHETICAL =
  /\((?=[^)]*\b(?:rinsed|drained|patted|chopped|minced|diced|sliced|trimmed|removed|softened|melted|divided|peeled|shredded|grated|cubed|halved|crushed|crosswise|lengthwise|thinly|finely|coarsely|roughly|for (?:serving|garnish|roasting|marinating|the)|to taste|plus more|optional)\b)[^)]*\)/gi

/** Leading quantity text ("1¾ pounds", "½ cup", "4 large") that belongs in the amount column. */
const LEADING_QUANTITY =
  /^[\d\s./¼½¾⅓⅔⅛⅜⅝⅞-]*\s*(?:pounds?|lbs?|ounces?|oz|grams?|g|kg|cups?|tbsps?|tablespoons?|tsps?|teaspoons?|ml|l|liters?|cloves?|cans?|large|medium|small|whole|bunch(?:es)?|heads?|sprigs?|slices?|sticks?|packages?|pinch(?:es)?)?\b\.?\s*/i

/**
 * Reduces a free-text display ingredient to something readable on a shopping list.
 *
 * Only used on the fallback path, where all that exists is a single prose line such as
 * `"1¾ pounds (approx. 800g) bone-in, skin-on chicken parts (any mix of thighs, drumsticks…)"`.
 * That whole sentence previously became the row label — while the amount was *also* rendered
 * beside it, so short entries came out doubled ("½ Tsp ½ Tsp Sea Salt"). Strips the leading
 * quantity when the amount column already carries it, drops prep-only parentheticals, and leaves
 * anything it can't confidently trim alone rather than risk destroying the ingredient.
 */
export function shoppingNameFromDisplayIngredient(rawName: string, amount: string): string {
  let name = String(rawName || '').trim()
  if (!name) return 'unknown'

  // Drop a leading copy of the amount so it isn't printed twice.
  const amt = String(amount || '').trim()
  if (amt && name.toLowerCase().startsWith(amt.toLowerCase())) {
    name = name.slice(amt.length).trim()
  } else if (amt) {
    const stripped = name.replace(LEADING_QUANTITY, '').trim()
    // Only accept the strip if something substantial survives — otherwise the "quantity" was
    // the ingredient (e.g. an entry that is literally just "2 lemons").
    if (stripped.length >= 3) name = stripped
  }

  name = name
    .replace(PREP_PARENTHETICAL, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim()
  name = name.replace(/[,;:\s]+$/, '').replace(/^[,;:\s]+/, '')

  return name.toLowerCase() || String(rawName).trim().toLowerCase()
}

/** Keyword categoriser for the fallback path, where no stored category exists. Previously every
 * such ingredient was filed under "Other", which is what made a whole week's list look
 * uncategorised. Deliberately conservative: an unrecognised ingredient still lands in "Other". */
// Order is significant — the first match wins, so narrower phrases must be tested before the
// broad single words that would otherwise swallow them. Each rule below is placed to beat a
// specific real collision: "chicken broth" is pantry not meat; "corn tortillas" is bakery not
// produce (corn); "black pepper" and "onion powder" are spices, while "bell pepper" and "yellow
// onion" are produce.
const CATEGORY_KEYWORDS: Array<[RegExp, string]> = [
  [/\b(broth|stock|bouillon)\b/i, 'Pantry'],
  [/\b(chicken|beef|pork|steak|bacon|sausage|turkey|lamb|shrimp|salmon|cod|fish|tofu)\b/i, 'Meat'],
  [/\b(milk|cream|butter|cheese|yogurt|yoghurt|eggs?|buttermilk|parmesan|mozzarella)\b/i, 'Dairy'],
  [/\b(bread|tortillas?|buns?|rolls?|baguette|pita|naan)\b/i, 'Bakery'],
  [/\b(frozen|ice cream)\b/i, 'Frozen'],
  [
    /\b(salt|black pepper|white pepper|peppercorns?|paprika|cumin|coriander|cinnamon|oregano|chili powder|turmeric|nutmeg|cayenne|garlic powder|onion powder|seasoning|spices?)\b/i,
    'Spices',
  ],
  [
    /\b(onions?|garlic|ginger|peppers?|tomato(?:es)?|potato(?:es)?|carrots?|celery|lemons?|limes?|cilantro|parsley|basil|thyme|spinach|lettuce|cabbage|broccoli|cauliflower|mushrooms?|avocados?|apples?|scallions?|shallots?|herbs?|corn|cucumbers?|zucchini|peas)\b/i,
    'Produce',
  ],
  [
    /\b(oil|vinegar|flour|sugar|rice|pasta|beans?|chickpeas?|lentils?|sauce|paste|honey|syrup|canned|powder|extract|water)\b/i,
    'Pantry',
  ],
]

/**
 * The unit to print on a grocery row, agreeing with the number beside it.
 *
 * The purchasable unit comes from the AI pass, which returns whichever spelling it feels like and
 * always a plural — real rows read "1 lbs Baby Red Potatoes", "1 heads Cauliflower", "1 bunches
 * Collard Greens". Normalising through the unit vocabulary makes the spelling follow the count.
 *
 * Bare counts print nothing: "1 whole Avocado" becomes "1 Avocado", since "whole" and "unit" are
 * how a count gets written down, not something you say out loud.
 *
 * An unrecognised unit is passed through untouched — "1 can of chipotles in adobo" is a real
 * answer, and mangling it would be worse than leaving it.
 */
export function groceryUnitLabel(unit: string | null | undefined, amount?: number): string {
  const raw = String(unit ?? '').trim()
  if (!raw) return ''

  const normalized = normalizeUnit(raw)
  if (!normalized.id) return raw

  return unitLabel(normalized.id, amount)
}

export function guessCategoryFromName(name: string): string {
  const text = String(name || '')
  for (const [pattern, category] of CATEGORY_KEYWORDS) {
    if (pattern.test(text)) return category
  }
  return 'Other'
}

/**
 * The stored category for an ingredient, looked up by name rather than by position.
 *
 * `structuredIngredients` is the only place a category lives, but it drifted out of step with the
 * display list — 56 recipes disagree on length — so matching by index would file ingredients under
 * whatever happened to sit at that offset. Keying on `ingredientKey` also means "garlic cloves"
 * finds the category stored for "garlic".
 */
export function storedCategoryLookup(recipe: Recipe): (name: string) => string | undefined {
  const byKey = new Map<string, string>()
  for (const structured of recipe.structuredIngredients ?? []) {
    const key = ingredientKey(structured.name)
    const category = String(structured.category ?? '').trim()
    if (key && category && !byKey.has(key)) byKey.set(key, category)
  }
  return (name: string) => byKey.get(ingredientKey(name))
}

/**
 * The short shopping name stored for an ingredient, looked up the same way as the category.
 *
 * The display name is the recipe's own wording, prep and all — "Yukon Gold potatoes, unpeeled,
 * halved lengthwise, and cut crosswise into ½-inch-thick slices". That is right on the recipe page
 * and wrong on a shopping list, where none of it changes what you put in the trolley. The
 * structured name is the one field where the AI's rewriting is an asset rather than the drift it
 * is everywhere else, so it is used for this and nothing else.
 *
 * Absent (or unmatched, since the two lists have drifted apart on 56 recipes) means the display
 * name stands.
 */
export function storedShoppingNameLookup(recipe: Recipe): (name: string) => string | undefined {
  const byKey = new Map<string, string>()
  for (const structured of recipe.structuredIngredients ?? []) {
    const key = ingredientKey(structured.name)
    const name = String(structured.name ?? '').trim()
    if (key && name && !byKey.has(key)) byKey.set(key, name)
  }
  return (name: string) => byKey.get(ingredientKey(name))
}

/**
 * True once an ingredient has been through the normalisation migration, i.e. it carries a real
 * number and a canonical unit rather than a free-text amount. See lib/ingredient-parse.ts.
 */
export function isNormalised(ingredient: Ingredient): boolean {
  return typeof ingredient.quantity === 'number' || Boolean(ingredient.unit)
}

export function buildRawShoppableIngredients(recipes: Recipe[]): ShoppableIngredient[] {
  const items: ShoppableIngredient[] = []

  for (const recipe of recipes) {
    // Prefer the display list once it has been normalised. It is now the better-structured of the
    // two: a numeric quantity on 90% of ingredients against a free-text amount, one canonical unit
    // spelling against 311, and the printed name rather than the AI-rewritten one that turned
    // "1 teaspoon sugar" into "granulated sugar". `structuredIngredients` is consulted only for
    // the category, which is the one field it still holds exclusively.
    const display = recipe.ingredients ?? []
    if (display.length > 0 && display.some(isNormalised)) {
      const storedCategory = storedCategoryLookup(recipe)
      for (const ing of display) {
        const name = String(ing.name || '').trim()
        if (!name) continue
        // A recognised unit wins even when it renders as nothing — `piece` is a bare count, and
        // falling through to the raw amount there printed the quantity twice ("1  1  large egg").
        // The same goes for a count with no unit at all ("1 carrot" is stored as quantity 1,
        // amount "1"): the amount *is* the quantity, so using it as the unit printed "1 1 Carrot".
        // The amount text is only a unit when there is no number to print beside it ("to taste").
        const hasQuantity = typeof ing.quantity === 'number'
        const unit = ing.unit
          ? unitLabel(ing.unit, ing.quantity) || 'unit'
          : hasQuantity
            ? 'unit'
            : ing.amount || 'unit'
        items.push({
          name: name.toLowerCase(),
          purchaseAmount: typeof ing.quantity === 'number' ? ing.quantity : 0,
          purchaseUnit: unit,
          category: normalizeCategory(storedCategory(name) ?? guessCategoryFromName(name)),
          sources: [
            {
              recipeId: recipe.id,
              recipeTitle: recipe.title,
              originalAmount: ing.original || `${ing.amount} ${name}`.trim(),
            },
          ],
        })
      }
      continue
    }

    if (Array.isArray(recipe.structuredIngredients) && recipe.structuredIngredients.length > 0) {
      for (const ing of recipe.structuredIngredients) {
        items.push({
          name: ing.name,
          purchaseAmount: ing.amount,
          purchaseUnit: ing.unit || 'unit',
          category: normalizeCategory(ing.category),
          sources: [
            {
              recipeId: recipe.id,
              recipeTitle: recipe.title,
              originalAmount: ing.original || `${ing.amount} ${ing.unit}`,
            },
          ],
        })
      }
    } else {
      for (const ing of recipe.ingredients || []) {
        const rawName = ing.name || ''
        const amount = ing.amount || ''
        items.push({
          name: shoppingNameFromDisplayIngredient(rawName, amount),
          purchaseAmount: 0,
          purchaseUnit: amount || 'unit',
          category: guessCategoryFromName(rawName),
          sources: [
            {
              recipeId: recipe.id,
              recipeTitle: recipe.title,
              originalAmount: amount ? `${amount} ${rawName}` : rawName,
            },
          ],
        })
      }
    }
  }

  return items
}
