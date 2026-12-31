import {
  convert,
  formatQuantity,
  gramsForIngredient,
  ingredientKey,
  listStepIngredients,
  normalizeUnit,
  parseIngredientLine,
  parseStepMarkup,
  unitLabel,
  withMeasuredIngredients,
  type IngredientItem,
  type RecipeDoc,
} from '@emilio/culinary'
import { markStep } from '$lib/recipes/step-text'
import { CLEANED_UP_AT, asCleanedUp, tidy, writtenLine } from './clean-up'

interface Snapshot {
  savedAt?: string
  data?: { ingredients?: unknown; structuredIngredients?: unknown }
}

/** A recipe with the older copies that Chefboard keeps on it. */
export type SavedRecipe = RecipeDoc & {
  previousVersion?: Snapshot | null
  originalVersion?: Snapshot | null
  /** Every photographed page, when there is more than one. */
  sourcePages?: string[]
}

export interface Measure {
  quantity: number
  unit?: string
}

/** One saved line that may have lost its first number. */
export interface Suspect {
  index: number
  row: IngredientItem
  /** Its name, also where the row has a broken one ("-ounce can beans"). */
  food: string
  kind: 'joined' | 'fraction' | 'size' | 'part'
  /** The line as it is saved, and as it was if the number is put back. */
  saved: string
  before: string
  now: Measure
  was: Measure
  missing: number
}

export interface Evidence {
  from: 'copy' | 'shopping' | 'step' | 'wording' | 'weight' | 'web' | 'line' | 'size'
  says: 'was' | 'now'
  /** Settles it on its own, rather than only pointing one way. */
  isProof: boolean
  text: string
}

export const near = (a: number, b: number, slack = 0.02) => Math.abs(a - b) <= Math.abs(b) * slack

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase()

const unitOf = (unit: string | undefined) => normalizeUnit(unit || 'piece').id ?? tidy(unit).toLowerCase()

/** The quantity in the other one's unit, or null when a cook can't compare the two. */
function inUnitOf(measure: Measure, other: Measure): number | null {
  const [from, to] = [unitOf(measure.unit), unitOf(other.unit)]
  return from === to ? measure.quantity : convert(measure.quantity, from, to)
}

export function isSameAmount(a: Measure, b: Measure): boolean {
  const quantity = inUnitOf(a, b)
  return quantity !== null && near(quantity, b.quantity)
}

export function showAmount({ quantity, unit }: Measure): string {
  return [formatQuantity(quantity), unitLabel(unit, quantity)].filter(Boolean).join(' ')
}

export function measureOf(item: Partial<IngredientItem>): Measure | null {
  const [{ quantity, unit }] = withMeasuredIngredients([item])
  return typeof quantity === 'number' ? { quantity, ...(unit ? { unit } : {}) } : null
}

/** "Brussels sprouts" and "fresh Brussels sprouts, trimmed" are the same food; "salt" and "salted butter" are not. */
export function isSameFood(a: string, b: string): boolean {
  const [short, long] = [ingredientKey(a).split(' '), ingredientKey(b).split(' ')].sort(
    (x, y) => x.length - y.length,
  )
  if (!short[0] || !long[0]) return false
  return short[short.length - 1] === long[long.length - 1] && short.every((word) => long.includes(word))
}

/** Close enough to prove something, or to write to: butter is not peanut butter. */
export const isExactFood = (a: string, b: string) => ingredientKey(a) !== '' && ingredientKey(a) === ingredientKey(b)

/** A looser name ("beef" for "beef chuck") that isn't the exact name of another line. */
export function isLooseFood(name: string, suspect: Suspect, rows: readonly IngredientItem[]): boolean {
  return (
    isSameFood(name, suspect.food) &&
    !rows.some((row, index) => index !== suspect.index && isExactFood(row.name, name))
  )
}

const list = (value: unknown): Array<Record<string, unknown>> =>
  Array.isArray(value) ? value.filter((item) => item && typeof item === 'object') : []

function snapshots(recipe: SavedRecipe): Snapshot[] {
  return [recipe.originalVersion, recipe.previousVersion].filter(
    (copy): copy is Snapshot => typeof copy?.savedAt === 'string' && copy.savedAt < CLEANED_UP_AT,
  )
}

/** Ingredient lines from copies of the recipe that were made before the clean-up. */
export function oldLines(recipe: SavedRecipe): string[] {
  return snapshots(recipe)
    .flatMap((copy) => list(copy.data?.ingredients))
    .filter((item) => !item.original)
    .map(writtenLine)
    .filter(Boolean)
}

interface ShoppingRow {
  original: string
  name: string
  measure: Measure | null
}

/** The separate list both apps kept for shopping. The clean-up never touched it. */
export function shoppingRows(recipe: SavedRecipe): ShoppingRow[] {
  return [
    ...list(recipe.structuredIngredients),
    ...snapshots(recipe).flatMap((copy) => list(copy.data?.structuredIngredients)),
  ].map((item) => {
    const quantity = Number(item.amount)
    const unit = normalizeUnit(tidy(item.unit))
    // An unknown unit is often the food itself ("2 lemon"), so it is compared as a bare count.
    return {
      original: tidy(item.original),
      name: tidy(item.name),
      measure: quantity > 0 ? { quantity, ...(unit.id ? { unit: unit.id } : {}) } : null,
    }
  })
}

type Side = 'was' | 'now'

/** Only counts when everything found points the same way. */
function agreed<T extends { says: Side }>(found: T[]): T | null {
  return found.length > 0 && found.every(({ says }) => says === found[0].says) ? found[0] : null
}

function sideOf(suspect: Suspect, measure: Measure | null): Side | null {
  if (!measure) return null
  if (isSameAmount(measure, suspect.was)) return 'was'
  return isSameAmount(measure, suspect.now) ? 'now' : null
}

/** Another line of the recipe is the same food in the amount this one may have had. */
function isTakenByAnother(suspect: Suspect, rows: readonly IngredientItem[]): boolean {
  return rows.some((row, index) => {
    if (index === suspect.index || !isSameFood(row.name, suspect.food)) return false
    const measure = measureOf(row)
    return Boolean(measure && isSameAmount(measure, suspect.was))
  })
}

interface Match {
  says: Side
  isProof: boolean
}

export function fromLines(
  suspect: Suspect,
  lines: readonly string[],
  rows: readonly IngredientItem[],
): (Match & { line: string }) | null {
  const exact = lines.flatMap((line): Array<Match & { line: string }> => {
    if (same(line, suspect.saved)) return [{ says: 'now', line, isProof: true }]
    return same(line, suspect.before) || same(asCleanedUp(line), suspect.saved)
      ? [{ says: 'was', line, isProof: true }]
      : []
  })
  if (exact.length > 0) return agreed(exact)
  if (isTakenByAnother(suspect, rows)) return null

  const byName = lines.flatMap((line) => {
    const { name, quantity, unit } = parseIngredientLine(line)
    if (quantity === undefined || !isLooseFood(name, suspect, rows)) return []
    const says = sideOf(suspect, { quantity, ...(unit ? { unit } : {}) })
    return says ? [{ says, line, isProof: isExactFood(name, suspect.food) }] : []
  })
  return agreed(byName.filter(({ isProof }) => isProof)) ?? agreed(byName)
}

function fromShopping(
  suspect: Suspect,
  recipe: SavedRecipe,
  rows: readonly IngredientItem[],
): Match | null {
  const read = (from: ShoppingRow[], isProof: boolean) =>
    agreed(
      from.flatMap(({ original, measure }): Match[] => {
        const says =
          sideOf(suspect, measure) ??
          (same(original, suspect.before) ? 'was' : same(original, suspect.saved) ? 'now' : null)
        return says ? [{ says, isProof }] : []
      }),
    )
  const all = shoppingRows(recipe)
  const byLine = all.filter(
    ({ original }) =>
      original &&
      [suspect.saved, suspect.before].some((line) => same(line, original) || same(line, asCleanedUp(original))),
  )
  if (byLine.length > 0) return read(byLine, true)
  if (isTakenByAnother(suspect, rows)) return null
  const byName = all.filter(({ name }) => isExactFood(name, suspect.food))
  return byName.length > 0
    ? read(byName, true)
    : read(all.filter(({ name }) => isLooseFood(name, suspect, rows)), false)
}

const SENTENCE = /(?<=[.!?])\s+(?=[A-Z(])/

function quote(text: string): string {
  const words = tidy(text)
  return `“${words.length > 170 ? `${words.slice(0, 167).trimEnd()}…` : words}”`
}

/** What the recipe's own steps say about each food, worked out once for all its lines. */
export function readSteps(recipe: SavedRecipe, rows: readonly IngredientItem[]) {
  const sentences = (Array.isArray(recipe.steps) ? recipe.steps : [])
    .flatMap((step) => tidy(step).split(SENTENCE))
    .filter(Boolean)
  const sources = withMeasuredIngredients([...rows])
  const used = listStepIngredients(
    sources,
    sentences.map((sentence) => parseStepMarkup(markStep(sentence))),
  )
  return used.flatMap(({ uses }, index) =>
    uses.flatMap(({ ingredient, quantity, unit }) =>
      typeof quantity === 'number'
        ? [{ ingredient, measure: { quantity, ...(unit ? { unit } : {}) }, sentence: sentences[index] }]
        : [],
    ),
  )
}

function fromSteps(suspect: Suspect, uses: ReturnType<typeof readSteps>): Evidence | null {
  if (suspect.kind === 'size') return null
  const mine = uses
    .filter(({ ingredient }) => ingredient === suspect.index)
    .flatMap(({ measure, sentence }) => {
      const quantity = inUnitOf(measure, suspect.now)
      return quantity === null ? [] : [{ quantity, measure, sentence }]
    })

  const whole = mine.find(({ quantity }) => near(quantity, suspect.was.quantity))
  if (whole) {
    return { from: 'step', says: 'was', isProof: true, text: `A step says ${quote(whole.sentence)}` }
  }
  const isMore = (quantity: number) =>
    quantity > suspect.now.quantity * 1.05 && quantity < suspect.was.quantity * 1.05
  const more = mine.find(({ quantity }) => isMore(quantity))
  if (more) {
    return {
      from: 'step',
      says: 'was',
      isProof: false,
      text: `One step alone uses more than ${showAmount(suspect.now)}: ${quote(more.sentence)}`,
    }
  }
  const total = mine.reduce((sum, { quantity }) => sum + quantity, 0)
  return mine.length > 1 && near(total, suspect.was.quantity)
    ? {
        from: 'step',
        says: 'was',
        isProof: false,
        text: `Together the steps use ${showAmount({ ...suspect.now, quantity: total })}.`,
      }
    : null
}

const SPELLED_OUT: Record<string, string> = {
  pounds: 'pound', ounces: 'ounce', cups: 'cup', teaspoons: 'teaspoon', tablespoons: 'tablespoon',
  quarts: 'quart', pints: 'pint', gallons: 'gallon', liters: 'liter', litres: 'litre', lbs: 'lb',
  sticks: 'stick', inches: 'inch', kilograms: 'kilogram', cans: 'can', bunches: 'bunch', heads: 'head',
  packages: 'package', bags: 'bag', loaves: 'loaf', jars: 'jar',
}
const SINGULAR = new Set(Object.values(SPELLED_OUT).filter((word) => word !== 'lb'))
const FIRST_WORDS = /^(\d+\s+\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\s*\/\s*\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞])\s+([a-z]+)/i

const isAtMostOne = (number: string) => number === '1' || /^[2-9]\s*\/|^[¼½¾⅓⅔⅛⅜⅝⅞]/.test(number)

/** The words other lines put after their number: "1 teaspoons" and "2 cup" show a recipe's habit. */
function habitsOf(suspect: Suspect, rows: readonly IngredientItem[]) {
  const others = rows.flatMap((row, index) => {
    const [, number, word] = index === suspect.index ? [] : (FIRST_WORDS.exec(tidy(row.original)) ?? [])
    if (!number) return []
    const isPlural = Boolean(SPELLED_OUT[word.toLowerCase()])
    return isPlural || SINGULAR.has(word.toLowerCase()) ? [{ number, isPlural }] : []
  })
  const isMore = (number: string) => /^\d+(?:\s+\d+\/\d+|\s*[¼½¾⅓⅔⅛⅜⅝⅞])?$/.test(number) && number !== '1'
  return {
    alwaysPlural: others.some(({ number, isPlural }) => isPlural && isAtMostOne(number)),
    alwaysSingular: others.some(({ number, isPlural }) => !isPlural && isMore(number)),
    usesBoth: others.some(({ number, isPlural }) => isPlural && isMore(number)),
  }
}

/** Recipes write "1/2 pound" but "1 1/2 pounds", and the clean-up left the word as it was. */
export function fromWording(
  suspect: Suspect,
  rows: readonly IngredientItem[],
  isPluralHabit: boolean,
): Evidence | null {
  if (suspect.kind !== 'fraction') return null
  const [, number, word] = FIRST_WORDS.exec(suspect.saved) ?? []
  if (!number?.includes('/')) return null
  const habit = habitsOf(suspect, rows)
  const single = SPELLED_OUT[word.toLowerCase()]
  if (single) {
    if (isPluralHabit || habit.alwaysPlural) return null
    return {
      from: 'wording',
      says: 'was',
      isProof: false,
      text: `It is saved as “${number} ${word}”. A recipe would write “${number} ${single}”, so a number in front is missing.`,
    }
  }
  // Recipes with "tsp" and "lb" in them often write "1 1/2 cup" too, so "cup" needs more than that.
  const isTelling = word.toLowerCase() === 'cup' ? habit.usesBoth : SINGULAR.has(word.toLowerCase())
  return isTelling && !habit.alwaysSingular
    ? { from: 'wording', says: 'now', isProof: false, text: `It is written as “${number} ${word}”, and that fits.` }
    : null
}

const SECOND_MEASURE = /(\d+(?:[.,]\d+)?)\s*-?\s*(kilograms?|kg|grams?|g|milliliters?|ml|liters?|l|ounces?|oz|pounds?|lbs?)\b/gi

/** "1/2 pounds (680 g)": the second amount wasn't changed, so it can be worked back. */
function fromSecondMeasure(suspect: Suspect): Evidence | null {
  if (suspect.kind === 'size') return null
  const family = normalizeUnit(suspect.now.unit).family
  if (family !== 'weight' && family !== 'volume') return null
  const asides = [tidy(suspect.row.note), ...[...suspect.saved.matchAll(/\(([^)]*)\)/g)].map((m) => m[1])]

  for (const [shown, number, unit] of asides.join('; ').matchAll(SECOND_MEASURE)) {
    const other = normalizeUnit(unit)
    if (!other.id) continue
    const amount = Number(number.replace(',', '.'))
    const isCloser = (measure: Measure) => {
      const exact = convert(measure.quantity, unitOf(measure.unit), other.id!)
      if (exact !== null) return near(amount, exact, 0.12)
      const grams = gramsForIngredient(suspect.food, measure.quantity, measure.unit)
      const given = convert(amount, other.id!, 'g')
      return grams !== null && given !== null && near(given, grams, 0.35)
    }
    const [isWas, isNow] = [isCloser(suspect.was), isCloser(suspect.now)]
    if (isWas === isNow) continue
    const says = isWas ? 'was' : 'now'
    return {
      from: 'weight',
      says,
      isProof: true,
      text: `The line also gives ${shown.trim()}, and that is ${showAmount(suspect[says])}.`,
    }
  }
  return null
}

export function gatherEvidence(
  suspect: Suspect,
  recipe: SavedRecipe,
  context: {
    rows: readonly IngredientItem[]
    copies: readonly string[]
    uses: ReturnType<typeof readSteps>
    isPluralHabit: boolean
    webLines?: readonly string[]
  },
): Evidence[] {
  const { rows, copies, uses, isPluralHabit, webLines } = context
  const found: Array<Evidence | null> = []

  if (suspect.kind === 'joined') {
    found.push({
      from: 'line',
      says: 'was',
      // "2-1/2 pound lobsters" can also be two small ones.
      isProof: !/^\S+\s*-?(?:pound|ounce|inch)\b/i.test(suspect.saved),
      text: `The recipe’s own line says ${quote(suspect.saved)}, and the app read it as ${showAmount(suspect.now)}.`,
    })
  }

  const copy = fromLines(suspect, copies, rows)
  if (copy) {
    found.push({
      from: 'copy',
      says: copy.says,
      isProof: copy.isProof,
      text: `An older copy of the recipe says ${quote(copy.line)}`,
    })
  }

  const shopping = fromShopping(suspect, recipe, rows)
  // Without its printed line, the ingredient was written again later, and maybe the shopping
  // details with it. Then the two agreeing proves nothing.
  if (shopping && (shopping.says === 'was' || suspect.row.original)) {
    found.push({
      from: 'shopping',
      ...shopping,
      text: `The shopping details saved with this recipe say ${showAmount(suspect[shopping.says])}.`,
    })
  }

  const web = webLines && fromLines(suspect, webLines, rows)
  if (web) {
    found.push({ from: 'web', says: web.says, isProof: web.isProof, text: `Its web page says ${quote(web.line)}` })
  }

  found.push(fromSecondMeasure(suspect), fromSteps(suspect, uses), fromWording(suspect, rows, isPluralHabit))
  return found.filter((entry) => entry !== null)
}
