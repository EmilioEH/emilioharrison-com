/**
 * What an ingredient weighs, from the fixed list in `food-weights.ts`.
 *
 * Nothing here calls a model or the network, so the same food weighs the same in every recipe.
 * It stays silent rather than guessing: a missing weight is a small gap, a wrong one looks
 * authoritative and is worse than nothing.
 */

import { FOOD_WEIGHTS, type FoodWeight } from './food-weights'
import { amountMeasure } from './ingredient-parse'
import { SAME_FOOD } from './food-names'
import { ingredientKey } from './ingredient-names'
import { convert, normalizeUnit } from './units'
import { singular, splitWords } from './word-forms'

/** Below this, a rounded gram figure is noise in the shopping list and the amount checks. */
const MINIMUM_USEFUL_GRAMS = 5

/** Words `ingredientKey` drops although they change what the food is, and names that mislead. */
const REWRITES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bcrushed (?:red|hot) pepper(?: flake)?\b|\b(?:red|hot) (?:pepper|chil[ei]) flake\b/, 'chili flake'],
  [/\b(?:canned )?crushed tomato\b/, 'tinned tomato'],
  [/\bcanned (?:diced|chopped|whole)(?: peeled)? tomato\b/, 'canned tomato'],
  [/\bfresh (?:\w+ )?bread ?crumb\b/, 'soft bread crumb'],
  [/\bbreadcrumb\b/, 'bread crumb'],
  // Without "fresh", oregano in a recipe is the dried kind.
  [/^(?!.*\b(?:fresh|dried)\b)(.*)\boregano\b/, '$1dried oregano'],
]

/**
 * The search's groups of names that also weigh the same. Chicken broth isn't one: its group holds
 * bouillon. Neither is cornstarch, because cornflour can be fine cornmeal.
 */
const SAME_WEIGHT = new Set([
  ...['chickpea', 'scallion', 'cilantro', 'zucchini', 'eggplant', 'bell pepper', 'arugula', 'romaine', 'beet'],
  ...['ketchup', 'mayonnaise', 'barbecue', 'parmesan', 'chili', 'yogurt', 'powdered sugar', 'baking soda', 'heavy cream'],
])
const singularWords = (text: string) => splitWords(text).map((word) => singular(word.text).replace(/oe$/, 'o')).join(' ')
const OTHER_NAMES = SAME_FOOD.map((names) => names.map(singularWords)).flatMap((names) => {
  const food = names.find((name) => SAME_WEIGHT.has(name))
  return food ? names.filter((name) => name !== food).map((name) => [new RegExp(`\\b${name}\\b`), food] as const) : []
}).sort(([a], [b]) => b.source.length - a.source.length)

/** Words that say nothing about what a cup of the food weighs. */
const HARMLESS = new Set(
  `a an of the or and thawed good best high quality favorite store bought homemade home made organic pure real natural
  ripe cold warm lukewarm chilled boiling very extra plain regular traditional classic
  boneless skinless unsalted salted sodium low reduced less free fat full lowfat nonfat sharp mild aged imported
  italian block bagged jarred prepackaged pre washed prewashed toasted roasted raw uncooked whole firmly
  loosely tightly lightly thick thin american such`.split(/\s+/),
)

/** Accents, plurals and other names out of the way. Nothing is guessed from part of a name. */
function key(name: string): string {
  return ingredientKey([...OTHER_NAMES, ...REWRITES].reduce((text, [from, to]) => text.replace(from, to), singularWords(name)))
}

const BY_NAME = new Map(FOOD_WEIGHTS.flatMap((food) => [food.name, ...(food.other ?? [])].map((name) => [key(name), food])))

/** The exact name first, then without words that don't matter: "sharp aged cheddar" is cheddar. */
function lookUp(name: string): FoodWeight | undefined {
  const full = key(name)
  const plain = full.split(' ').filter((word) => !HARMLESS.has(word) && !/^\d+$/.test(word)).join(' ')
  const without = (text: string) => text.replace(/ (?:cheese|kernel|chunk|floret|rib|spear|strip|sheet|stick)$/, '')
  return [full, plain, without(plain)].map((text) => BY_NAME.get(text)).find(Boolean)
}

/** "chicken, beef, or vegetable broth" has one weight when all three weigh about the same, and null when they don't. */
function findSameWeight(text: string): FoodWeight | null | undefined {
  const [, listed, last] = /^([^,]+(?:,[^,]+)+?),?\s+or\s+([^,]+)$/i.exec(text) ?? []
  if (!listed) return undefined
  const noun = last.trim().split(' ').at(-1)!
  const foods = [...listed.split(','), last].map((one) => lookUp(`${one.trim()} ${noun}`) ?? lookUp(one.trim()))
  // "onion, chopped or sliced" is no list of foods.
  if (!foods.every((food) => food !== undefined)) return undefined
  const cups = foods.map((food) => food.cup ?? NaN)
  return Math.max(...cups) <= Math.min(...cups) * 1.15 ? foods[0] : null
}

/** "kale or spinach" is weighed as kale, and "tomato or marinara sauce" as tomato sauce. */
export function findFoodWeight(name: string | null | undefined): FoodWeight | undefined {
  const same = findSameWeight(String(name ?? '').replace(/\([^)]*\)/g, ' ').trim())
  if (same !== undefined) return same ?? undefined
  const text = String(name ?? '')
    .replace(/\([^)]*\)/g, ' ')
    .split(/,|\s(?:such as|like|from|plus|with|for|preferably)\s/i)[0]
    .trim()
    .replace(/^(?:or|plus)\s+/i, '')
  const exact = lookUp(text)
  if (exact) return exact
  const [first, ...others] = text.split(/\s+or\s+|\s*\/\s*/i)
  if (!others.length) return undefined
  const noun = others.at(-1)!.split(' ').at(-1)!
  return [`${first} ${noun}`, first, ...others].map(lookUp).find(Boolean)
}

/** Grams in a cup of a food. `state` is how it is cut: grated carrots pack looser than chopped. */
export function gramsPerCup(name: string | null | undefined, state = ''): number | undefined {
  const food = findFoodWeight(name)
  const words = `${name ?? ''} ${state}`.toLowerCase()
  const cut = Object.entries(food?.cuts ?? {}).find(([word]) => new RegExp(`\\b${word}\\b`).test(words))
  return cut?.[1] ?? food?.cup
}

const SIZE = /\b(extra[- ]large|small|medium|large)\b/i
const PART = /\b(clove|stalk|rib|slice|strip|spear|sheet|stick|head)s?\b/i

/** Grams in one of a counted food, such as an onion, a clove of garlic or a slice of bacon. */
export function gramsPerPiece(name: string, amount = ''): number | undefined {
  const food = findFoodWeight(name)
  // "Baby" is dropped from names, but a baby carrot is a sixth of a carrot.
  if (!food || /\b(?:baby|mini)\b/i.test(name)) return undefined
  const words = `${amount} ${name}`
  const size = SIZE.exec(words)?.[0].toLowerCase().replace('-', ' ')
  const part = PART.exec(words)?.[0].toLowerCase().replace(/s$/, '')
  if (part) return food.per?.[`${size} ${part}`] ?? food.per?.[part]
  // An egg with no size is a large one, so its other sizes are named in full.
  const sized = food.per?.[`${size} ${food.name}`] ?? (size === 'small' || size === 'large' ? food[size] : undefined)
  return sized ?? food.each
}

/**
 * Grams for a measured ingredient, or null when that can't be known.
 *
 * Rounded the way a scale reads: whole grams under 100, then to the nearest 5.
 */
export function gramsForIngredient(
  name: string | null | undefined,
  quantity: number | null | undefined,
  unitId: string | null | undefined,
): number | null {
  if (typeof quantity !== 'number' || !Number.isFinite(quantity) || quantity <= 0) return null
  // Only volume needs the list. A weight is already the answer, and a count has no fixed volume.
  if (!unitId || normalizeUnit(unitId).family !== 'volume') return null

  const perCup = gramsPerCup(name)
  const cups = convert(quantity, unitId, 'cup')
  if (!perCup || cups === null) return null

  const grams = cups * perCup
  if (grams < MINIMUM_USEFUL_GRAMS) return null

  return grams < 100 ? Math.round(grams) : Math.round(grams / 5) * 5
}

const roundGrams = (grams: number) =>
  `${grams < 100 ? Math.max(1, Math.round(grams)) : Math.round(grams / 5) * 5} g`

/** "4 (6-oz)" and "1 can (15 oz)": the size is of each one. */
const EACH_SIZE = /\(\s*(?:about\s+)?(\d+(?:\.\d+)?)[\s-]*(ounces?|oz|pounds?|lbs?|grams?|g)\.?\s*(?:each)?\s*\)/i

/** `isAverage` for counted foods: no two onions weigh the same. */
type Weighed = { grams: number; isAverage?: boolean }

function weigh(name: string, amount: string, state?: string): Weighed | undefined {
  const { quantity, unit } = amountMeasure(amount)
  const { family } = normalizeUnit(unit ?? '')
  if (quantity && unit && family === 'weight') {
    const grams = convert(quantity, unit, 'g')
    return grams === null ? undefined : { grams }
  }
  if (quantity && unit && family === 'volume') {
    const perCup = gramsPerCup(name, state)
    const cups = convert(quantity, unit, 'cup')
    return perCup && cups !== null ? { grams: cups * perCup } : undefined
  }

  const rest = amount.replace(/\([^)]*\)/g, ' ').replace(SIZE, ' ').replace(PART, ' ').replace(/\s+/g, ' ').trim()
  const { quantity: count, unit: container } = amountMeasure(rest)
  if (!count) return undefined
  const each = EACH_SIZE.exec(amount)
  if (each) {
    const grams = convert(count * Number(each[1]), normalizeUnit(each[2]).id ?? each[2], 'g')
    return grams === null ? undefined : { grams }
  }
  // "1 bunch" or "2 cans" of something says nothing about how much is in it.
  if (container && normalizeUnit(container).id !== 'piece') return undefined
  const one = gramsPerPiece(name, amount)
  // A stick of butter is always the same.
  return one ? { grams: count * one, isAverage: !/\bstick/i.test(amount) } : undefined
}

const NUMBER = '[\\d¼½¾⅓⅔⅛⅜⅝⅞]+(?:[ ./][\\d¼½¾⅓⅔⅛⅜⅝⅞]+)?'
/** "3 to 4 cloves", but not "1 to 1½ inches". */
const RANGE = new RegExp(`^(${NUMBER})\\s*(?:to|or|-|–)\\s*(${NUMBER})(?!\\s*-?\\s*inch)(.*)$`, 'i')
/** "½ plus ⅛ teaspoon" and "1 cup plus 2 tablespoons": a number with no unit has the next one's. */
const PLUS = new RegExp(`^(${NUMBER})(.*?)\\s+(?:plus|and|\\+)\\s+(${NUMBER})(.*)$`, 'i')

/** "~2 cups" and "about 2 cups" weigh about as much as 2 cups. */
const ROUGHLY = /^(?:[~≈]|(?:about|approx\.?|approximately|around|roughly)(?=\s))\s*/i

/**
 * The weight to show beside an amount. Small spoons count too: the family wants a weight on every
 * line. A counted food gets an average, so it says "about". Amounts already in grams get nothing.
 */
export function weightText(name: string, printed: string, state?: string): string | undefined {
  const amount = printed.trim().replace(ROUGHLY, '')
  const isRough = amount !== printed.trim()
  if (/\d\s*(?:g|kg|grams?|kilos?|kilograms?)\b/i.test(amount.replace(/\([^)]*\)/g, ''))) return undefined
  const say = (all: Array<Weighed | undefined>) => {
    if (!all.every((one) => one !== undefined)) return undefined
    const [low, high] = all.map(({ grams }) => roundGrams(grams))
    const about = isRough || all[0].isAverage ? 'about ' : ''
    return about + (high && high !== low ? low.replace(/ g$/, ` to ${high}`) : low)
  }
  const plus = PLUS.exec(amount)
  if (plus) {
    const [first, second] = [weigh(name, `${plus[1]}${plus[2].trim() ? plus[2] : plus[4]}`, state), weigh(name, `${plus[3]}${plus[4]}`, state)]
    return first && second ? say([{ grams: first.grams + second.grams, isAverage: first.isAverage }]) : undefined
  }
  const range = RANGE.exec(amount)
  return say(range ? [range[1], range[2]].map((number) => weigh(name, `${number}${range[3]}`, state)) : [weigh(name, amount, state)])
}
