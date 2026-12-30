import { consolidateGroceryList, extractItemsForRecipe } from './consolidate-grocery'
import { ingredientKey } from './ingredient-names'
import type { GroceryItem, GrocerySourceBreakdown, IngredientItem, RecipeDoc } from './types'

/**
 * Checks the AI's shopping list against the recipes, because the AI sometimes skips a food and
 * nobody notices until they are home from the store.
 *
 * Names never match word for word ("garlic cloves, minced" becomes "garlic"), so both sides are
 * reduced to the words that decide what you pick off the shelf. When it's unclear whether a food is
 * covered, it counts as missing: a food listed twice is easy to spot, a missing one is not.
 */

/** Different names for the same thing on the shelf. Applied in order, on singular words. */
const SAME_FOOD: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bhalf (?:and )?half\b/, 'halfandhalf'],
  [/^(?:juice|zest) (?:of|from) (?:\d+ |a |one |half )*/, ''],
  [/\b(?:green|spring) onion\b/, 'scallion'],
  [/\bstock\b/, 'broth'],
  [/\bgarbanzo(?: bean)?\b/, 'chickpea'],
  [/\b(?:confectioner|icing) sugar\b/, 'powdered sugar'],
  [/\bprawn\b/, 'shrimp'],
  [/\baubergine\b/, 'eggplant'],
  [/\bcourgette\b/, 'zucchini'],
  [/\b(?:capsicum|sweet pepper)\b/, 'bell pepper'],
  [/\byoghurt\b/, 'yogurt'],
  [/\bparmigiano(?: reggiano)?\b/, 'parmesan'],
  [/\b(?:heavy )?whipping cream\b/, 'heavy cream'],
  [/\b(?:minced beef|hamburger meat|beef mince)\b/, 'ground beef'],
  [/\b(?:neutral|canola|cooking) oil\b/, 'vegetable oil'],
  [/\b(?:chile|chilli|chilly)\b/, 'chili'],
  [/\bmayo\b/, 'mayonnaise'],
  [/\brocket\b/, 'arugula'],
  [/\b(lemon|lime|orange|grapefruit) (?:juice|zest|wedge|peel|rind|slice|half)\b/, '$1'],
  [/\begg (?:yolk|white|wash)\b/, 'egg'],
  [/\bcelery (?:rib|stick|heart)\b/, 'celery'],
  [/\bcorn (?:kernel|ear|cob)\b/, 'corn'],
  [/\b(broccoli|cauliflower) (?:floret|crown)\b/, '$1'],
  [/\bginger (?:root|knob)\b/, 'ginger'],
  [/\b(scallion|parsley|cilantro) (?:stem|green|white|part|top)\b/, '$1'],
  [
    /\b(parmesan|cheddar|mozzarella|gruyere|feta|gouda|provolone|ricotta|monterey jack|pecorino|romano|asiago|fontina|brie|havarti|manchego|mascarpone) cheese\b/,
    '$1',
  ],
]

/** Words that don't change which item you pick up. */
const DESCRIPTORS = new Set(
  (
    'a an of the or such as about plus more unsalted salted boneless skinless skin on bone in extra ' +
    'virgin lean organic ripe raw cooked uncooked frozen canned can jarred jar bag package bottle ' +
    'low sodium reduced lowfat nonfat fat full plain unsweetened all purpose ap good quality store ' +
    'bought homemade prepared cold hot warm thick thin cut bite sized size long short grain flat ' +
    'curly regular pure natural fine coarse cracked squeezed toasted sharp mild aged granulated ' +
    'heaping scant handful pinch your favorite'
  ).split(' '),
)

const GROUND_MEATS = new Set(['beef', 'pork', 'turkey', 'chicken', 'lamb', 'veal', 'meat', 'bison'])

/** Last words that add nothing once the kind is named: "penne pasta" is penne. */
const GENERIC_LAST_WORDS = new Set(
  'pasta noodle cheese lettuce steak fillet filet seasoning bread mushroom squash pepper rice loaf'.split(' '),
)

const SALT_AND_PEPPER_WORDS = new Set(
  'salt pepper black white kosher sea table ground freshly fresh cracked coarse fine flaky and to taste each'.split(' '),
)
const WATER_WORDS = new Set(
  'water ice cube cubed cold warm hot boiling lukewarm tap filtered pasta cooking reserved room temperature starchy'.split(' '),
)

interface FoodName {
  words: Set<string>
  last: string
  preserved: 'dried' | 'fresh' | null
}

function plainText(raw: string): string {
  return raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
}

function toFoodName(raw: string): FoodName | null {
  const text = plainText(raw)
  let key = ingredientKey(text.replace(/-/g, ' '))
  for (const [pattern, replacement] of SAME_FOOD) key = key.replace(pattern, replacement)

  const all = key.split(/\s+/).filter(Boolean)
  const isGroundMeat = all.includes('ground') && all.some((word) => GROUND_MEATS.has(word))
  const words = all.filter(
    (word) =>
      !DESCRIPTORS.has(word) &&
      word !== 'dried' &&
      word !== 'dry' &&
      (word !== 'ground' || isGroundMeat),
  )
  if (words.length === 0) return null
  return {
    words: new Set(words),
    last: words[words.length - 1],
    preserved: /\b(?:dried|dry)\b/.test(text) ? 'dried' : /\bfresh\b/.test(text) ? 'fresh' : null,
  }
}

/** "white or yellow onion" is satisfied by either onion. */
function alternatives(raw: string): FoodName[] {
  const text = raw.replace(/\([^)]*\)/g, ' ').split(',')[0]
  const options = text.split(/\s+or\s+|\//i).map((part) => part.trim()).filter(Boolean)
  const whole = toFoodName(text)
  const names = options.length > 1 ? options.map(toFoodName) : []
  const lastWord = whole?.last
  // "white or yellow onion": the first option borrows the shared last word.
  const borrowed =
    options.length > 1 && lastWord
      ? options.slice(0, -1).map((option) => toFoodName(`${option} ${lastWord}`))
      : []
  return [whole, ...names, ...borrowed].filter((name): name is FoodName => name !== null)
}

function isSubset(small: FoodName, large: FoodName): boolean {
  for (const word of small.words) if (!large.words.has(word)) return false
  return true
}

function preservedClash(a: FoodName, b: FoodName): boolean {
  return a.preserved !== null && b.preserved !== null && a.preserved !== b.preserved
}

function isSameFood(a: FoodName, b: FoodName): boolean {
  return a.words.size === b.words.size && isSubset(a, b) && !preservedClash(a, b)
}

/** One name is the other with extra detail: "onion" and "yellow onion", "penne" and "penne pasta". */
function isLooseMatch(a: FoodName, b: FoodName): boolean {
  if (preservedClash(a, b)) return false
  const [small, large] = a.words.size <= b.words.size ? [a, b] : [b, a]
  if (!isSubset(small, large)) return false
  return small.last === large.last || GENERIC_LAST_WORDS.has(large.last)
}

/** Water, ice, plain salt and black pepper are never on the list (see the AI's instructions). */
function isLeftOffOnPurpose(raw: string): boolean {
  const words = ingredientKey(plainText(raw)).split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  return (
    (words.every((word) => SALT_AND_PEPPER_WORDS.has(word)) &&
      words.some((word) => word === 'salt' || word === 'pepper')) ||
    (words.every((word) => WATER_WORDS.has(word)) &&
      words.some((word) => word === 'water' || word === 'ice'))
  )
}

interface StoreRow {
  item: GroceryItem
  name: FoodName
}

interface RecipeLine {
  item: IngredientItem
  names: FoodName[]
}

function creditsRecipe(row: GroceryItem, recipe: RecipeDoc): boolean {
  if (row.sourceRecipeIds.length === 0 && row.sourceBreakdown.length === 0) return true
  const title = recipe.title?.trim().toLowerCase()
  return (
    row.sourceRecipeIds.includes(recipe.id) ||
    row.sourceBreakdown.some(
      (source) =>
        source.recipeId === recipe.id ||
        (Boolean(title) && source.recipeTitle?.trim().toLowerCase() === title),
    )
  )
}

/** The AI copies the recipe's own words into the row's source, like "½ cup carrots, diced". */
function sourceMentionsLine(row: GroceryItem, recipe: RecipeDoc, line: RecipeLine): boolean {
  return row.sourceBreakdown.some((source) => {
    if (source.recipeId !== recipe.id || !source.amountText) return false
    const mentioned = toFoodName(source.amountText.replace(/^[\d\s./¼-¾⅐-⅞–-]+/, ''))
    if (!mentioned) return false
    return line.names.some((name) => isSubset(name, mentioned) && name.last === mentioned.last)
  })
}

/**
 * Returns the AI's rows plus a row for every ingredient of the uncooked meals that none of them
 * covers, in the recipe's own scaled amounts.
 */
export function addMissingIngredients(
  rows: readonly GroceryItem[],
  meals: ReadonlyArray<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }>,
  opts: { householdStaples: readonly string[]; planSignature: string },
): GroceryItem[] {
  const result = [...rows]
  const storeRows: StoreRow[] = []
  rows.forEach((item) => {
    const name = toFoodName(item.displayName)
    if (name) storeRows.push({ item, name })
  })

  const credits = new Map<string, GrocerySourceBreakdown[]>()
  const missingMeals: Array<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }> = []

  for (const meal of meals) {
    if (meal.isCooked) continue
    const { recipe } = meal

    const lines: RecipeLine[] = extractItemsForRecipe(recipe)
      .map(({ item }) => item)
      .filter((item) => item?.name?.trim() && !isLeftOffOnPurpose(item.name))
      .map((item) => ({ item, names: alternatives(item.name) }))
    const ownRows = storeRows.filter(({ item }) => creditsRecipe(item, recipe))

    /** A row that is exactly another food in this recipe can't also stand in for this one. */
    const belongsToAnotherLine = (row: StoreRow, line: RecipeLine) =>
      lines.some((other) => other !== line && other.names.some((name) => isSameFood(name, row.name)))

    const missing: IngredientItem[] = []
    for (const line of lines) {
      const covered = ownRows.some(
        (row) =>
          line.names.some((name) => isSameFood(name, row.name)) ||
          (line.names.some((name) => isLooseMatch(name, row.name)) &&
            !belongsToAnotherLine(row, line)) ||
          sourceMentionsLine(row.item, recipe, line),
      )
      if (covered) continue

      // On the list for another recipe: show that this recipe needs it too.
      const shared = storeRows.find((row) => line.names.some((name) => isSameFood(name, row.name)))
      if (shared) {
        const [plain] = consolidateGroceryList(
          [{ ...meal, recipe: withOnly(recipe, [line.item]) }],
          opts,
        )
        const list = credits.get(shared.item.key) ?? []
        list.push(...(plain?.sourceBreakdown ?? []))
        credits.set(shared.item.key, list)
        continue
      }
      missing.push(line.item)
    }
    if (missing.length > 0) {
      missingMeals.push({ ...meal, recipe: withOnly(recipe, missing) })
    }
  }

  const credited = result.map((item): GroceryItem => {
    const extra = credits.get(item.key)
    if (!extra) return item
    return {
      ...item,
      sourceRecipeIds: [...new Set([...item.sourceRecipeIds, ...extra.map((s) => s.recipeId)])],
      sourceBreakdown: [...item.sourceBreakdown, ...extra],
    }
  })

  const usedKeys = new Set(credited.map((item) => item.key))
  for (const item of consolidateGroceryList(missingMeals, opts)) {
    let key = item.key
    for (let suffix = 2; usedKeys.has(key); suffix++) key = `${item.key}-${suffix}`
    usedKeys.add(key)
    credited.push({
      ...item,
      key,
      displayName: item.displayName.split(',')[0].trim() || item.displayName,
      isStoreOptimized: true,
      planSignature: opts.planSignature,
    })
  }
  return credited
}

function withOnly(recipe: RecipeDoc, ingredients: IngredientItem[]): RecipeDoc {
  return { ...recipe, cookingLayout: undefined, ingredients }
}
