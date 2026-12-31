import type { GoogleGenAI, Schema } from '@google/genai'
import { DEFAULT_AISLE_ORDER, classifyAisle } from './aisles'
import { addMissingIngredients } from './grocery-coverage'
import { readGeminiCall, type GeminiCallOptions } from './gemini-call'
import { usableGroceryItems } from './grocery-items'
import { ingredientKey, singularize } from './ingredient-names'
import { amountMeasure, parseIngredientLine } from './ingredient-parse'
import { GEMINI_TEXT_MODEL } from './normalize-recipe-core'
import { isPantryStapleItem } from './pantry-staples'
import { roundQuantity } from './servings-scale'
import { formatQuantity, normalizeUnit, unitLabel } from './units'
import type {
  GroceryItem,
  GrocerySourceBreakdown,
  IngredientItem,
  PlannedMeal,
  RecipeDoc,
  UnitFamily,
} from './types'

const SIGNATURE_VERSION = 'v1'
const MAX_ATTEMPTS = 2

const BARE_COUNT_UNITS = new Set([
  '',
  'whole',
  'piece',
  'pieces',
  'unit',
  'units',
  'count',
  'item',
  'items',
  'each',
  'small',
  'medium',
  'large',
  'medium-large',
])

const MASS_NOUNS = new Set([
  'celery',
  'garlic',
  'ginger',
  'cilantro',
  'parsley',
  'dill',
  'basil',
  'thyme',
  'rosemary',
  'mint',
  'oregano',
  'sage',
  'tarragon',
  'spinach',
  'kale',
  'arugula',
  'broccoli',
  'cauliflower',
  'lettuce',
  'rice',
  'bread',
  'cheese',
  'corn',
  'butter',
  'milk',
  'cream',
  'half-and-half',
  'broth',
  'stock',
  'flour',
  'sugar',
  'salt',
  'meat',
  'beef',
  'pork',
  'chicken',
  'turkey',
  'fish',
  'salmon',
  'tofu',
  'yogurt',
  'chard',
  'bok choy',
  'fennel',
  'asparagus',
  'chives',
  'greens',
  'oats',
  'quinoa',
  'pasta',
  'juice',
  'water',
  'wine',
  'vinegar',
  'oil',
])

const GENERIC_NAMES = new Set([
  'cheese',
  'shredded cheese',
  'meat',
  'ground meat',
  'lean ground meat',
  'herbs',
  'fresh herbs',
  'spices',
  'vegetables',
  'veggies',
  'produce',
  'protein',
])

const OMIT_ALWAYS_KEYS = new Set(['water', 'ice'])

const TRAILING_PREP_RE =
  /,\s*(?:finely|coarsely|roughly|thinly|freshly|lightly)?\s*(?:diced|chopped|minced|sliced|grated|shredded|crushed|cubed|halved|quartered|julienned|peeled|trimmed|rinsed|drained|melted|softened|divided|optional|to taste|for garnish|for serving).*$/i

const LEADING_PREP_RE =
  /^(?:(?:finely|coarsely|roughly|thinly|freshly|lightly)\s+)?(?:diced|chopped|minced|sliced|peeled|trimmed|crushed)\s+/i

const SYSTEM_PROMPT = `
You are an expert Grocery Shopping Assistant helping a family prepare a grocery shopping list.

**YOUR CRITICAL TASK:**
Analyze ALL planned recipe ingredients and convert them into common, STORE-PURCHASABLE grocery units. Think about what you ACTUALLY pick up and put in a shopping cart at a grocery store.

**INPUT FORMAT:**
Each ingredient line has [CATEGORY:xxx] [RECIPE_ID:xxx] [RECIPE_TITLE:xxx] tags for aisle hints and source tracking.
Amounts have already been scaled for the household's planned servings.
A line with no number ("to taste", "a pinch") is written that way in the recipe. Do not invent a huge amount for it — either omit it if it is on the OMIT list below, or give the smallest sensible purchasable unit.

**MANDATORY CONVERSION RULES — ALWAYS APPLY THESE:**

**ONE ITEM PER ROW — NEVER GROUP:**
- Every row is exactly one thing you pick up off a shelf. Never put several ingredients in one row.
- WRONG: "Fresh Herbs (Parsley, Thyme, Dill)". RIGHT: separate rows — "fresh parsley", "fresh thyme", "fresh dill" — each with its own amount and only the recipes that use that herb as sources.
- Never put a list, a choice, or a prep note in the name: no commas, no parentheses, no "or" (e.g. turn "white or yellow onion" into "yellow onion"; turn "carrots, diced" into "carrots").

**COMBINE SYNONYMOUS ITEMS, KEEP SPECIFIC PRODUCTS SEPARATE:**
- Combine synonymous variants of the same store item into one row: e.g. "fresh flat-leaf parsley" + "fresh parsley" → "fresh parsley"; "garlic cloves" + "minced garlic" → "garlic"; "yellow onion" + "white or yellow onion" → "yellow onion".
- Strip preparation words ("diced", "chopped", "finely chopped", "minced", "sliced", "shredded", "peeled", "medium") from the store name.
- Keep the specific product name: "lean ground turkey", "sharp cheddar cheese", "boneless skinless chicken thighs", "smoked sausage".
- NEVER generalize: not "ground meat" for ground turkey, not "cheese" for cheddar, not "herbs" for parsley.
- Keep genuinely different items separate: different cheeses, different meats, chicken breasts vs chicken thighs, fresh vs dried herbs.

**PRODUCE — Convert to whole store-purchasable items:**
- Garlic (any cloves, tbsp, minced, finely chopped) → "X heads" (10 cloves = 1 head, round UP; 4 cloves = 1 head)
- Lemon/lime juice, zest, or wedges → "X lemons" or "X limes" (3 tbsp juice = 1 fruit, round UP)
- Onions (tbsp, cups, diced, chopped, sliced) → "X yellow onions" / "X red onions" (1 cup diced = 1 onion, round UP)
- Each fresh herb (parsley, thyme, cilantro, dill, basil, rosemary, etc.) → its own row in "bunches". One bunch is about 2 cups of leaves/sprigs, so 1 bunch covers several tablespoons or sprigs across multiple recipes. Only go above 1 bunch when combined recipes need more than 2 cups of that herb.
- Celery (tbsp, cups diced/chopped, stalks) → "X bunches" (1 bunch = 8–10 stalks ≈ 4 cups chopped; ½ cup diced = 1 stalk = 1 bunch)
- Scallions / green onions → "X bunches" (1 bunch = 6–8 scallions)
- Carrots (tbsp, cups diced/chopped, pieces) → whole count (e.g. 2 carrots for ½–1 cup diced) or "X bags" if 8+ carrots
- Potatoes → whole count or "X lbs"
- Bell peppers → whole count (any fraction = 1 whole)
- Broccoli florets/crowns → "X heads"
- Ginger → "X pieces"
- Mushrooms → "X packages" or "X oz"

**DAIRY & EGGS:**
- Butter (tbsp, cups) → "X sticks" (1 stick = 8 tbsp = ½ cup, round UP)
- Eggs → individual count (e.g. 4 eggs)
- Milk / cream / half-and-half → cups, pints, or quarts
- Cheese → keep variety in name; amount in "oz" or "packages"

**PANTRY:**
- Broth / stock (cups) → "X cartons" (1 carton = 4 cups, round UP) or "X cans" (1 can = 2 cups)
- Tomato paste (tbsp) → "X cans" (1 small can = 6 tbsp) or "X tubes"
- Canned goods (beans, diced tomatoes, corn, coconut milk) → "X cans"
- Dry pasta / rice / grains / flour / sugar → keep in lbs, oz, bags, or boxes (keep realistic store amounts)

**MEAT & SEAFOOD:**
- Keep in pounds ("lbs") or ounces ("oz") with the cut and animal in the name, aggregated across recipes.

**OMIT ENTIRELY:**
- Water and ice
- Plain salt (salt, kosher salt, sea salt, table salt) and plain black pepper (black pepper, ground pepper, pepper to taste)
- NOTE: Keep cooking oils (olive oil, etc.), butter, garlic, onions, flour, sugar, spices, sauces, and other real ingredients so the household can check them in their Quick Pantry Sweep.

**CRITICAL — NEVER OUTPUT THESE UNITS FOR PRODUCE OR BUTTER:**
- Never output "tbsp", "tsp", "cups", "sprigs", "cloves", "florets", "wedges", "squeeze", "diced", "chopped", "minced", or "sliced" as the purchase unit for fresh produce or butter. Always convert to store units (whole, heads, bunches, sticks, bags, packages).

**AMOUNTS:**
- Convert each recipe's amount into the store unit FIRST, then sum them. Never add numbers from different units.
- Counted store units (whole, bunches, heads, cans, cartons, packages, bags, boxes, bottles, jars, sticks, tubes, loaves) MUST be whole numbers (round UP).
- Measured units (lb, oz, cups, pints, quarts) may use clean common fractions (¼, ⅓, ½, ⅔, ¾).
- When purchaseUnit is "whole", make the item name agree with the number: "1 yellow onion", "2 yellow onions", "2 carrots", "1 bell pepper".

**SOURCE TRACKING:**
- Include ALL contributing recipe IDs and titles from the input tags, with their ORIGINAL recipe amounts copied cleanly (using fractions like "½ cup", never decimals like "0.5 cup"). List each recipe once per row.

**AISLE ASSIGNMENT:**
Assign each item to ONE of these 8 aisles:
1. Produce
2. Meat & Seafood
3. Dairy & Eggs
4. Bakery
5. Pantry
6. Frozen
7. Household
8. Other
`

const SMART_GROCERY_SCHEMA = {
  type: 'OBJECT',
  properties: {
    ingredients: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: {
          name: { type: 'STRING' },
          purchaseAmount: { type: 'NUMBER' },
          purchaseUnit: { type: 'STRING' },
          aisle: { type: 'STRING' },
          sources: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              properties: {
                recipeId: { type: 'STRING' },
                recipeTitle: { type: 'STRING' },
                originalAmount: { type: 'STRING' },
              },
              required: ['recipeId', 'recipeTitle', 'originalAmount'],
            },
          },
        },
        required: ['name', 'purchaseAmount', 'purchaseUnit', 'aisle', 'sources'],
      },
    },
  },
  required: ['ingredients'],
} as unknown as Schema

export interface GeneratedStoreRow {
  name: string
  purchaseAmount: number
  purchaseUnit: string
  aisle: string
  sources: Array<{
    recipeId: string
    recipeTitle: string
    originalAmount: string
  }>
}

function createTimeoutSignal(
  timeoutMs: number,
  externalSignal?: AbortSignal,
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController()

  if (externalSignal?.aborted) {
    controller.abort(externalSignal.reason)
    return { signal: controller.signal, cleanup: () => {} }
  }

  const timer = setTimeout(() => {
    controller.abort(new Error(`AI grocery request timed out after ${timeoutMs}ms`))
  }, timeoutMs)

  const onExternalAbort = () => controller.abort(externalSignal?.reason)
  externalSignal?.addEventListener('abort', onExternalAbort)

  const cleanup = () => {
    clearTimeout(timer)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }

  return { signal: controller.signal, cleanup }
}

/** Converts decimals in human-written recipe strings into cooking fractions ("0.5 cup" -> "½ cup"). */
export function readableAmountText(text: string | null | undefined): string {
  return String(text ?? '').replace(/(?<![\d.])(\d*\.\d+)(?![\d.])/g, (raw) => {
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? formatQuantity(value) : raw
  })
}

function isBareCountUnit(unit: string): boolean {
  return BARE_COUNT_UNITS.has(String(unit ?? '').trim().toLowerCase())
}

function isCountUnit(unit: string): boolean {
  return isBareCountUnit(unit) || normalizeUnit(unit).family === 'count'
}

function pluralizeWord(word: string): string {
  if (/s$/i.test(word)) return word
  if (/leaf$/i.test(word)) return word.slice(0, -1) + 'ves'
  if (/[^aeiou]y$/i.test(word)) return word.slice(0, -1) + 'ies'
  if (/(ch|sh|x|z)$/i.test(word)) return word + 'es'
  if (/(tomato|potato)$/i.test(word)) return word + 'es'
  return word + 's'
}

/** Makes a bare-count item name agree with its quantity ("1 yellow onion" vs "2 yellow onions"). */
export function nameForStoreCount(name: string, count: number): string {
  const text = String(name ?? '').trim()
  const match = /^(.*?)([A-Za-zÀ-ÿ-]+)(\s*)$/.exec(text)
  if (!match || /[(),]/.test(text)) return text
  const [, head, last, tail] = match
  const lower = last.toLowerCase()
  if (MASS_NOUNS.has(lower) || MASS_NOUNS.has(text.toLowerCase())) return text

  const singular = /leaves$/.test(lower) ? lower.replace(/leaves$/, 'leaf') : singularize(lower)
  const wanted = count > 1 ? pluralizeWord(singular) : singular
  if (wanted === lower) return text
  const cased =
    last[0] === last[0].toUpperCase() ? wanted[0].toUpperCase() + wanted.slice(1) : wanted
  return `${head}${cased}${tail}`
}

function stripPrepFromStoreName(raw: string): string {
  return raw
    .replace(/\([^)]*\)/g, ' ')
    .replace(TRAILING_PREP_RE, '')
    .replace(LEADING_PREP_RE, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function legacyCategoryLookup(recipe: RecipeDoc): Map<string, string> {
  const byKey = new Map<string, string>()
  for (const s of recipe.structuredIngredients ?? []) {
    const key = ingredientKey(s.name)
    const category = String(s.category ?? '').trim()
    if (key && category && !byKey.has(key)) byKey.set(key, category)
  }
  return byKey
}

function extractItemsForRecipe(
  recipe: RecipeDoc,
): Array<{ item: IngredientItem; legacyCategory?: string }> {
  if (recipe.cookingLayout && recipe.cookingLayout.ingredientGroups.length > 0) {
    return recipe.cookingLayout.ingredientGroups.flatMap((group) =>
      group.items.map((item) => ({ item })),
    )
  }
  const categories = legacyCategoryLookup(recipe)
  return (recipe.ingredients ?? []).map((item) => ({
    item,
    legacyCategory: categories.get(ingredientKey(item.name)),
  }))
}

function formatScaledIngredientAmount(item: IngredientItem, multiplier: number): string {
  if (typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0) {
    const scaled = roundQuantity(Math.round(item.quantity * multiplier * 10000) / 10000)
    const norm = item.unit ? normalizeUnit(item.unit) : null
    const unitId = norm?.id ?? (item.unit ? item.unit.trim() : '')
    const label = unitId ? unitLabel(unitId, scaled) || (unitId === 'piece' ? '' : unitId) : ''
    return label ? `${formatQuantity(scaled)} ${label}`.trim() : formatQuantity(scaled)
  }

  const rawAmount = String(item.amount ?? '').trim()
  if (!rawAmount) return ''

  const parsed = amountMeasure(rawAmount)
  if (parsed.quantity !== undefined && Number.isFinite(parsed.quantity) && parsed.quantity > 0) {
    const scaled = roundQuantity(Math.round(parsed.quantity * multiplier * 10000) / 10000)
    if (multiplier === 1) {
      return readableAmountText(rawAmount)
    }
    const norm = parsed.unit ? normalizeUnit(parsed.unit) : null
    const unitId = norm?.id ?? (parsed.unit ? parsed.unit.trim() : '')
    const label = unitId ? unitLabel(unitId, scaled) || (unitId === 'piece' ? '' : unitId) : ''
    return label ? `${formatQuantity(scaled)} ${label}`.trim() : formatQuantity(scaled)
  }

  return readableAmountText(rawAmount)
}

/**
 * Formats scaled ingredient lines for a single planned recipe, suitable for both deterministic
 * plan-signature hashing and the Gemini grocery prompt.
 */
export function extractScaledRecipeLines(
  recipe: RecipeDoc,
  servingsMultiplier: number,
): Array<{ text: string; aisle: string }> {
  const multiplier =
    typeof servingsMultiplier === 'number' &&
    Number.isFinite(servingsMultiplier) &&
    servingsMultiplier > 0
      ? servingsMultiplier
      : 1

  const out: Array<{ text: string; aisle: string }> = []
  for (const { item, legacyCategory } of extractItemsForRecipe(recipe)) {
    const rawName = String(item.name ?? '').trim()
    if (!rawName) continue
    const amount = formatScaledIngredientAmount(item, multiplier)
    const prep = typeof item.prep === 'string' && item.prep.trim() ? item.prep.trim() : ''
    const aisle = classifyAisle(rawName, item.aisle ?? legacyCategory)
    const baseText = amount ? `${amount} ${rawName}` : rawName
    const fullText = prep && !baseText.toLowerCase().includes(prep.toLowerCase())
      ? `${baseText}, ${prep}`
      : baseText
    out.push({ text: fullText.trim(), aisle })
  }
  return out
}

function fnv1aHex(input: string): string {
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * Computes a deterministic, browser- and Worker-safe signature for the active week's uncooked
 * planned meals and their current ingredients. Returns `'empty'` when there are no uncooked
 * meals with ingredients.
 */
export function computeGroceryPlanSignature(
  meals: ReadonlyArray<Pick<PlannedMeal, 'recipeId' | 'servingsMultiplier' | 'isCooked'>>,
  recipesById: Record<string, RecipeDoc | undefined>,
): string {
  const entries: string[] = []
  for (const meal of meals) {
    if (meal.isCooked) continue
    const recipe = recipesById[meal.recipeId]
    if (!recipe) continue
    const mult =
      typeof meal.servingsMultiplier === 'number' &&
      Number.isFinite(meal.servingsMultiplier) &&
      meal.servingsMultiplier > 0
        ? Math.round(meal.servingsMultiplier * 1000) / 1000
        : 1
    const lines = extractScaledRecipeLines(recipe, mult)
    if (lines.length === 0) continue
    const lineHash = fnv1aHex(lines.map((l) => `${l.text}|${l.aisle}`).join('\n'))
    entries.push(`${meal.recipeId}@${mult}:${lineHash}`)
  }

  if (entries.length === 0) return 'empty'
  entries.sort()
  return `${SIGNATURE_VERSION}:${fnv1aHex(entries.join('|'))}`
}

/**
 * Returns true when the persisted grocery list's derived (non-manual) items already reflect
 * `expectedSignature` with store-unit optimization enabled.
 */
export function isGroceryListFreshForPlan(
  itemsByKey: Record<string, GroceryItem> | undefined,
  expectedSignature: string,
): boolean {
  const derived = Object.values(usableGroceryItems(itemsByKey)).filter(
    (item) => !item.isManual && !item.key.startsWith('manual:'),
  )
  if (expectedSignature === 'empty') {
    return derived.length === 0
  }
  if (derived.length === 0) return false
  return derived.every(
    (item) => item.isStoreOptimized === true && item.planSignature === expectedSignature,
  )
}

function formatMealsForPrompt(
  meals: ReadonlyArray<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }>,
): { promptText: string; hasIngredients: boolean } {
  const sections: string[] = []
  let hasIngredients = false

  for (const meal of meals) {
    if (meal.isCooked) continue
    const lines = extractScaledRecipeLines(meal.recipe, meal.servingsMultiplier)
    if (lines.length === 0) continue
    hasIngredients = true
    const formatted = lines
      .map(
        (line) =>
          `- ${line.text} [CATEGORY:${line.aisle}] [RECIPE_ID:${meal.recipe.id}] [RECIPE_TITLE:${meal.recipe.title}]`,
      )
      .join('\n')
    sections.push(`Recipe: ${meal.recipe.title} (${meal.recipe.id})\n${formatted}`)
  }

  return { promptText: sections.join('\n\n'), hasIngredients }
}

function tryRepairJson(raw: string): unknown | undefined {
  const trimmed = raw.trim()
  if (!trimmed) return undefined
  const firstBrace = trimmed.indexOf('{')
  if (firstBrace === -1) return undefined
  let candidate = trimmed.slice(firstBrace)
  // Strip markdown code fence if the model emitted one despite responseMimeType
  candidate = candidate.replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '').trim()
  try {
    return JSON.parse(candidate)
  } catch {
    // Attempt truncation repair by trimming back to the last complete object inside ingredients
    const lastObjectEnd = candidate.lastIndexOf('}')
    if (lastObjectEnd === -1) return undefined
    const sliced = candidate.slice(0, lastObjectEnd + 1)
    for (const suffix of [']}', '"}]}', '}]}']) {
      try {
        return JSON.parse(sliced + suffix)
      } catch {
        // try next suffix
      }
    }
    return undefined
  }
}

function coerceRow(raw: unknown): GeneratedStoreRow | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const name = String(r.name ?? '').trim()
  if (!name) return null
  const amount = Number(r.purchaseAmount)
  const sources = Array.isArray(r.sources)
    ? (r.sources as Record<string, unknown>[])
        .filter((s) => s && typeof s === 'object')
        .map((s) => ({
          recipeId: String(s.recipeId ?? '').trim(),
          recipeTitle: String(s.recipeTitle ?? '').trim(),
          originalAmount: readableAmountText(String(s.originalAmount ?? '').trim()),
        }))
        .filter((s) => Boolean(s.recipeId || s.recipeTitle))
    : []
  return {
    name,
    purchaseAmount: Number.isFinite(amount) && amount > 0 ? amount : 0,
    purchaseUnit: String(r.purchaseUnit ?? '').trim(),
    aisle: String(r.aisle ?? r.category ?? 'Other').trim(),
    sources,
  }
}

function lumpedNames(name: string): { head: string; items: string[] } | null {
  const match = /^([^(:]+?)\s*(?:\(([^)]*)\)|:\s*(.+))\s*$/.exec(name)
  if (!match) return null
  const head = match[1].trim()
  const inner = (match[2] ?? match[3] ?? '').trim()
  if (/\bor\b/i.test(inner)) return null
  const items = inner
    .split(/\s*,\s*|\s+and\s+|\s*&\s*/i)
    .map((s) => s.replace(/^and\s+/i, '').trim())
    .filter(Boolean)
  return items.length >= 2 ? { head, items } : null
}

function sourceMentions(
  source: { originalAmount: string },
  item: string,
): boolean {
  const key = ingredientKey(item)
  return key !== '' && ingredientKey(source.originalAmount).includes(key)
}

function splitLumped(row: GeneratedStoreRow): GeneratedStoreRow[] {
  const lumped = lumpedNames(row.name)
  if (!lumped) return [row]
  const fresh = /\bfresh\b/i.test(lumped.head)
  const share = row.purchaseAmount / lumped.items.length
  return lumped.items.map((part) => {
    const named = row.sources.filter((s) => sourceMentions(s, part))
    return {
      ...row,
      name: fresh && !/\bfresh\b/i.test(part) ? `fresh ${part.toLowerCase()}` : part.toLowerCase(),
      purchaseAmount:
        row.purchaseAmount > 0 && isCountUnit(row.purchaseUnit)
          ? Math.max(1, Math.round(share))
          : share,
      sources: named.length > 0 ? named : row.sources,
    }
  })
}

function bunchesNeeded(sources: Array<{ originalAmount: string }>): number {
  let explicit = 0
  let fraction = 0
  for (const source of sources) {
    const parsed = parseIngredientLine(source.originalAmount)
    const q = parsed.quantity ?? 0
    const unit = parsed.unit ?? ''
    if (unit === 'bunch') explicit += Math.ceil(q || 1)
    else if (unit === 'cup') fraction += q / 2
    else if (unit === 'stalk' || unit === 'piece' || (!unit && q > 0)) fraction += q / 8
    else if (unit === 'tbsp' || unit === 'tsp' || unit === 'sprig' || unit === 'leaf') {
      fraction += 0.1
    } else {
      fraction += 0.5
    }
  }
  return Math.max(1, explicit + Math.ceil(fraction - 0.001))
}

function resolveSpecificName(row: GeneratedStoreRow): string {
  const generic = row.name.toLowerCase().replace(/\s+/g, ' ').trim()
  if (!GENERIC_NAMES.has(generic) || row.sources.length === 0) return row.name
  const candidates = new Set(
    row.sources.map((s) => {
      const parsed = parseIngredientLine(s.originalAmount)
      return String(parsed.name || '')
        .toLowerCase()
        .replace(/\b(shredded|grated|crumbled|freshly)\b/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    }),
  )
  if (candidates.size !== 1) return row.name
  const [candidate] = [...candidates]
  if (!candidate || GENERIC_NAMES.has(candidate) || candidate === generic) return row.name
  return candidate
}

/**
 * Deterministic post-processing cleanup over raw AI store-unit rows (adapted from Chefboard's
 * `grocery-tidy.ts`): splits lumped items, caps bunch counts, replaces generic names, rounds
 * counts up to whole numbers, enforces singular/plural agreement, and removes water/ice.
 */
export function tidyGeneratedStoreRows(raw: readonly unknown[]): GeneratedStoreRow[] {
  return raw
    .map(coerceRow)
    .filter((row): row is GeneratedStoreRow => row !== null)
    .flatMap(splitLumped)
    .map((row): GeneratedStoreRow => {
      let purchaseAmount = row.purchaseAmount
      const unitId = normalizeUnit(row.purchaseUnit).id

      if (unitId === 'bunch' && purchaseAmount > 0) {
        purchaseAmount = Math.min(purchaseAmount, bunchesNeeded(row.sources))
      }
      if (purchaseAmount > 0) {
        purchaseAmount = isCountUnit(row.purchaseUnit)
          ? Math.max(1, Math.ceil(purchaseAmount - 0.01))
          : roundQuantity(Math.round(purchaseAmount * 100) / 100)
      }

      let name = stripPrepFromStoreName(resolveSpecificName(row))
      if (isBareCountUnit(row.purchaseUnit) && purchaseAmount > 0) {
        name = nameForStoreCount(name, purchaseAmount)
      }

      return {
        ...row,
        name,
        purchaseAmount,
      }
    })
    .filter((row) => {
      const key = ingredientKey(row.name)
      return Boolean(key) && !OMIT_ALWAYS_KEYS.has(key)
    })
}

function formatStoreAmountText(
  purchaseAmount: number,
  purchaseUnit: string,
): { quantity?: number; unit?: string; family?: UnitFamily; amountText: string } {
  const rawUnit = purchaseUnit.trim()
  const bareCount = isBareCountUnit(rawUnit)
  const norm = bareCount ? normalizeUnit('piece') : normalizeUnit(rawUnit)
  const unitId = norm.id ?? (rawUnit ? rawUnit.toLowerCase() : 'piece')
  const family: UnitFamily = norm.family ?? (isCountUnit(rawUnit) ? 'count' : 'imprecise')

  if (purchaseAmount <= 0) {
    return {
      ...(unitId && unitId !== 'piece' ? { unit: unitId, family } : {}),
      amountText: bareCount ? '' : rawUnit,
    }
  }

  const qtyText = formatQuantity(purchaseAmount)
  if (bareCount || unitId === 'piece') {
    return {
      quantity: purchaseAmount,
      unit: 'piece',
      family: 'count',
      amountText: qtyText,
    }
  }

  const label = unitLabel(unitId, purchaseAmount) || rawUnit
  return {
    quantity: purchaseAmount,
    unit: unitId,
    family,
    amountText: label ? `${qtyText} ${label}`.trim() : qtyText,
  }
}

function dedupeSources(
  sources: ReadonlyArray<{ recipeId: string; recipeTitle: string; originalAmount: string }>,
): { sourceRecipeIds: string[]; sourceBreakdown: GrocerySourceBreakdown[] } {
  const sourceRecipeIds: string[] = []
  const sourceBreakdown: GrocerySourceBreakdown[] = []
  const seenBreakdowns = new Set<string>()

  for (const src of sources) {
    if (src.recipeId && !sourceRecipeIds.includes(src.recipeId)) {
      sourceRecipeIds.push(src.recipeId)
    }
    const dedupeKey = `${src.recipeId}\0${src.recipeTitle.toLowerCase()}\0${src.originalAmount.toLowerCase()}`
    if (seenBreakdowns.has(dedupeKey)) continue
    seenBreakdowns.add(dedupeKey)
    sourceBreakdown.push({
      recipeId: src.recipeId,
      recipeTitle: src.recipeTitle,
      amountText: src.originalAmount,
    })
  }

  return { sourceRecipeIds, sourceBreakdown }
}

/**
 * Converts tidied AI store-unit rows into canonical `GroceryItem[]` ready for
 * `mergeGroceryItemsByKey`. Safely resolves any duplicate keys so no item is silently dropped.
 */
export function storeRowsToGroceryItems(
  rows: readonly GeneratedStoreRow[],
  opts: {
    householdStaples: readonly string[]
    planSignature: string
  },
): GroceryItem[] {
  const byKey = new Map<string, GroceryItem>()

  for (const row of rows) {
    const baseKey = ingredientKey(row.name) || row.name.toLowerCase()
    if (!baseKey) continue

    const measured = formatStoreAmountText(row.purchaseAmount, row.purchaseUnit)
    const aisle = classifyAisle(row.name, row.aisle)
    const { sourceRecipeIds, sourceBreakdown } = dedupeSources(row.sources)

    let targetKey = baseKey
    const existing = byKey.get(targetKey)
    if (existing) {
      if (
        existing.unit &&
        measured.unit &&
        existing.unit === measured.unit &&
        typeof existing.quantity === 'number' &&
        typeof measured.quantity === 'number'
      ) {
        // Merge duplicate rows with matching key & store unit
        const combinedQty = isCountUnit(existing.unit)
          ? Math.max(1, Math.ceil(existing.quantity + measured.quantity - 0.01))
          : roundQuantity(Math.round((existing.quantity + measured.quantity) * 100) / 100)
        const combinedMeasured = formatStoreAmountText(combinedQty, existing.unit)
        const combinedDisplay =
          existing.unit === 'piece'
            ? nameForStoreCount(existing.displayName, combinedQty)
            : existing.displayName
        const mergedSources = dedupeSources([
          ...existing.sourceBreakdown.map((s) => ({
            recipeId: s.recipeId,
            recipeTitle: s.recipeTitle,
            originalAmount: s.amountText,
          })),
          ...row.sources,
        ])
        byKey.set(targetKey, {
          ...existing,
          displayName: combinedDisplay,
          ...(combinedMeasured.quantity !== undefined ? { quantity: combinedMeasured.quantity } : {}),
          amountText: combinedMeasured.amountText,
          sourceRecipeIds: mergedSources.sourceRecipeIds,
          sourceBreakdown: mergedSources.sourceBreakdown,
        })
        continue
      }

      // Incompatible units on same base key: disambiguate cleanly so nothing is overwritten
      let suffix = 2
      while (byKey.has(`${baseKey}-${suffix}`)) {
        suffix += 1
      }
      targetKey = `${baseKey}-${suffix}`
    }

    const displayName = row.name.trim()
    byKey.set(targetKey, {
      key: targetKey,
      name: baseKey,
      displayName,
      aisle,
      ...(measured.quantity !== undefined ? { quantity: measured.quantity } : {}),
      ...(measured.unit !== undefined ? { unit: measured.unit } : {}),
      ...(measured.family !== undefined ? { family: measured.family } : {}),
      amountText: measured.amountText,
      sourceRecipeIds,
      sourceBreakdown,
      isPantryStaple:
        isPantryStapleItem(displayName, opts.householdStaples) ||
        isPantryStapleItem(baseKey, opts.householdStaples),
      pantrySweepReviewed: false,
      isPantrySkipped: false,
      isChecked: false,
      isManual: false,
      isStoreOptimized: true,
      planSignature: opts.planSignature,
    })
  }

  const aisleIndex = new Map(DEFAULT_AISLE_ORDER.map((a, idx) => [a, idx]))
  return [...byKey.values()].sort((a, b) => {
    const aRank = aisleIndex.get(a.aisle) ?? DEFAULT_AISLE_ORDER.length
    const bRank = aisleIndex.get(b.aisle) ?? DEFAULT_AISLE_ORDER.length
    if (aRank !== bRank) return aRank - bRank
    return a.displayName.localeCompare(b.displayName)
  })
}

async function runSingleAttempt(
  gemini: GoogleGenAI,
  promptText: string,
  opts: { timeoutMs: number; externalSignal?: AbortSignal } & GeminiCallOptions,
): Promise<unknown[]> {
  const { signal, cleanup } = createTimeoutSignal(opts.timeoutMs, opts.externalSignal)
  try {
    const response = await gemini.models.generateContent({
      model: opts.settings?.model ?? GEMINI_TEXT_MODEL,
      contents: [
        {
          role: 'user',
          parts: [{ text: SYSTEM_PROMPT }, { text: `Planned Recipes to Process:\n\n${promptText}` }],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: SMART_GROCERY_SCHEMA,
        abortSignal: signal,
        thinkingConfig: opts.settings?.thinkingConfig ?? { thinkingBudget: 0 },
        ...(opts.settings ? { maxOutputTokens: opts.settings.maxOutputTokens } : {}),
      },
    })
    opts.onCall?.(readGeminiCall(response))

    const rawText = typeof response.text === 'string' ? response.text.trim() : ''
    if (!rawText) {
      throw new Error('Gemini returned an empty grocery list response')
    }

    let parsed: { ingredients?: unknown }
    try {
      parsed = JSON.parse(rawText) as { ingredients?: unknown }
    } catch {
      const repaired = tryRepairJson(rawText)
      if (!repaired || typeof repaired !== 'object') {
        throw new Error('AI grocery response was incomplete JSON')
      }
      parsed = repaired as { ingredients?: unknown }
    }

    if (!Array.isArray(parsed.ingredients)) {
      throw new Error('AI grocery response was missing ingredients array')
    }
    return parsed.ingredients
  } finally {
    cleanup()
  }
}

/**
 * Analyzes all uncooked planned recipes with Gemini and converts their scaled ingredients into
 * common grocery-store purchasable units, then runs deterministic cleanup and maps to Our Table
 * `GroceryItem[]`. Any ingredient the AI left off is added back in the recipe's own amounts.
 */
export async function generateStoreGroceryList(
  gemini: GoogleGenAI,
  meals: ReadonlyArray<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }>,
  opts: {
    householdStaples: readonly string[]
    planSignature: string
    timeoutMs: number
    externalSignal?: AbortSignal
  } & GeminiCallOptions,
): Promise<GroceryItem[]> {
  const { promptText, hasIngredients } = formatMealsForPrompt(meals)
  if (!hasIngredients) return []

  let lastRows: GeneratedStoreRow[] = []
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const rawIngredients = await runSingleAttempt(gemini, promptText, {
      timeoutMs: opts.timeoutMs,
      externalSignal: opts.externalSignal,
      settings: opts.settings,
      onCall: opts.onCall,
    })
    lastRows = tidyGeneratedStoreRows(rawIngredients)
    if (lastRows.length > 0) {
      const items = storeRowsToGroceryItems(lastRows, {
        householdStaples: opts.householdStaples,
        planSignature: opts.planSignature,
      })
      return addMissingIngredients(items, meals, opts)
    }
  }

  throw new Error(
    `AI returned an empty grocery list ${MAX_ATTEMPTS} times in a row despite planned recipes with ingredients.`,
  )
}
