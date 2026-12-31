import { roundQuantity } from './servings-scale'
import { bestDisplayUnit, formatQuantity, normalizeUnit, unitLabel } from './units'

/** Small, exact changes to the words and numbers of a recipe in the cooking format. No AI. */

const FRACTIONS: Record<string, string> = {
  '1/2': '½', '1/3': '⅓', '2/3': '⅔', '1/4': '¼', '3/4': '¾', '1/8': '⅛', '3/8': '⅜', '5/8': '⅝', '7/8': '⅞',
}
const VALUES: Record<string, number> = {
  '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875,
}
const GLYPH = '[½⅓⅔¼¾⅛⅜⅝⅞]'
/** One number as a cookbook prints it: 2, 2.5, ½ or 1½. */
export const PRINTED_NUMBER = `(?:\\d+\\s?${GLYPH}|${GLYPH}|\\d+(?:\\.\\d+)?)`
const WITH_UNIT = new RegExp(`(${PRINTED_NUMBER})\\s+([a-z]+)(?![\\p{L}-])`, 'giu')

/** "1 1/2" is "1½", as in the family's cookbooks. */
export const tidyFractions = (text: string): string =>
  text
    .replace(/(\d+)(?:\s+|-)(\d\/\d)(?![\d/])/g, (all, whole: string, part: string) =>
      FRACTIONS[part] ? `${whole}${FRACTIONS[part]}` : all,
    )
    .replace(/(?<![\d/])\d\/\d(?![\d/])/g, (part) => FRACTIONS[part] ?? part)

export function readNumber(text: string): number {
  const glyph = text.at(-1) ?? ''
  return glyph in VALUES ? Number(text.slice(0, -1).trim() || 0) + VALUES[glyph] : Number(text)
}

/** Short units that agree with their number: "8 cup" is "8 cups", "2 tablespoons" is "2 tbsp". */
export function tidyAmount(text: string): string {
  return tidyFractions(text)
    .replace(WITH_UNIT, (all, number: string, word: string) => {
      const { id } = normalizeUnit(word)
      if (!id || id === 'piece') return all
      const label = id === 'lb' ? 'lb' : unitLabel(id, readNumber(number))
      return label ? `${number} ${label}` : all
    })
    .trim()
}

/** Keeps thirds, which `roundQuantity` turns into eighths: twice ⅓ cup is ⅔ cup, not ⅝. */
function kitchenNumber(value: number): number {
  const part = value % 1
  const isThird = Math.abs(part - 1 / 3) < 0.01 || Math.abs(part - 2 / 3) < 0.01
  return isThird && value < 10 ? value : roundQuantity(value)
}

const TEASPOONS: Record<string, number> = { tsp: 1, tbsp: 3, cup: 48 }
const isEven = (amount: number, part: number) => Math.abs(amount / part - Math.round(amount / part)) < 0.01

/** The unit a cook would reach for: 4 tbsp is ¼ cup, but 4 tsp stays 4 tsp, and ⅔ cup stays ⅔ cup. */
function kitchenUnit(amount: number, unit: string): { amount: number; unit: string } {
  if (unit in TEASPOONS) {
    if (unit === 'cup' && amount >= 0.25) return { amount, unit }
    const tsp = amount * TEASPOONS[unit]
    if (tsp >= 12 && isEven(tsp, 12)) return { amount: tsp / 48, unit: 'cup' }
    if (tsp >= 3 && (isEven(tsp, 1.5) || tsp > 12)) return { amount: tsp / 3, unit: 'tbsp' }
    return { amount: tsp, unit: 'tsp' }
  }
  // People do write these, but `bestDisplayUnit` would turn them into cups.
  return ['floz', 'pint', 'quart', 'gallon'].includes(unit) ? { amount, unit } : bestDisplayUnit(amount, unit)
}

/** Every number times `factor`, except sizes: "2 (15-oz) cans" for twice as many is "4 (15-oz) cans". */
export function scaleAmount(text: string, factor: number): string {
  if (!text || Math.abs(factor - 1) < 1e-9 || !(factor > 0)) return text
  const single = new RegExp(`^(${PRINTED_NUMBER})\\s+([a-z]+)$`, 'i').exec(text)
  const unit = single ? normalizeUnit(single[2]) : null
  if (single && unit?.id && (unit.family === 'volume' || unit.family === 'weight')) {
    const best = kitchenUnit(readNumber(single[1]) * factor, unit.id)
    const amount = kitchenNumber(best.amount)
    return `${formatQuantity(amount)} ${best.unit === 'lb' ? 'lb' : unitLabel(best.unit, amount)}`
  }
  const parts = text.split(/(\([^)]*\))/)
  const scaled = parts.map((part) =>
    part.startsWith('(')
      ? part
      : part.replace(new RegExp(`(?<![\\d.])${PRINTED_NUMBER}(?!\\d|\\s?-\\s?(?:oz|ounce|lb|pound|inch|g\\b))`, 'gi'), (number) =>
          formatQuantity(kitchenNumber(readNumber(number) * factor)),
        ),
  )
  const result = tidyAmount(scaled.join(''))
  // "2 (15-oz) can": the count is too far from its word for `tidyAmount`.
  const [count] = new RegExp(`^${PRINTED_NUMBER}`).exec(result) ?? []
  return result.replace(/(?<=[\s)])[a-z]+$/i, (word) => {
    const unit = normalizeUnit(word)
    return count && unit.id !== 'piece' && unit.family === 'count' ? unitLabel(unit.id, readNumber(count)) : word
  })
}

/** "Make-Ahead, Freezing & Notes": a line where most words have a capital says nothing about names. */
function isHeading(line: string): boolean {
  const words = line.match(/\p{L}[\p{L}'’]*/gu) ?? []
  const capitals = words.filter((word) => /^\p{Lu}/u.test(word)).length
  return !/^\W*\d/.test(line) && !/[.!?]\s*$/.test(line) && words.length > 1 && words.length <= 12 && capitals / words.length > 0.6
}

/** Words the recipe itself always writes with a capital, such as Parmesan, Dijon and Old Bay. */
export function readNames(source: string): Map<string, string> {
  const seen = new Map<string, { capital: string | null; plain: boolean }>()
  // "Make-Ahead, Freezing: cook it" opens with a heading of its own.
  const text = source.split('\n').flatMap((line) => line.split(/(?<=:)\s/)).filter((line) => !isHeading(line)).join('\n')
  // Only words in the middle of a sentence tell: a title or a first word has a capital anyway.
  for (const [, word] of text.matchAll(/(?<=[a-z\d½⅓⅔¼¾⅛),] )(\p{L}[\p{L}'’]+)/gu)) {
    const key = word.toLowerCase()
    const entry = seen.get(key) ?? { capital: null, plain: false }
    if (/^\p{Lu}\p{Ll}/u.test(word)) entry.capital = word
    else entry.plain = true
    seen.set(key, entry)
  }
  return new Map([...seen].flatMap(([key, { capital, plain }]) => (capital && !plain ? [[key, capital]] : [])))
}

const withNames = (text: string, names: ReadonlyMap<string, string>) =>
  text.replace(/\p{L}[\p{L}'’]+/gu, (word) => names.get(word.toLowerCase()) ?? word)

/** A food in lower case, apart from names: "Parmesan cheese". */
export function tidyFood(text: string, names: ReadonlyMap<string, string>): string {
  const first = text.split(' ')[0].toLowerCase()
  const lower = names.has(first) ? text : text.replace(/^\p{Lu}(?=\p{Ll})/u, (letter) => letter.toLowerCase())
  return withNames(lower, names)
}

/** Headings in sentence case: "FOR THE SAUCE" is "Sauce", "Roast The Fish" is "Roast the fish". */
export function tidyHeading(text: string, names: ReadonlyMap<string, string>): string {
  const plain = text.replace(/:$/, '').replace(/^for the\s+/i, '').trim()
  const lower = withNames(plain.toLowerCase(), names)
  return lower.replace(/^\p{L}/u, (letter) => letter.toUpperCase())
}

const TOOL_NAMES = new Set(['dutch', 'instant', 'bundt', 'kitchenaid', 'microplane', 'silpat', 'crock-pot', 'pyrex'])

/** Tools as part of a sentence: "fine-mesh strainer", but "Dutch oven". */
export const tidyTool = (tool: string): string =>
  TOOL_NAMES.has(tool.split(' ')[0].toLowerCase())
    ? tool.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())
    : tool.replace(/^\p{Lu}(?=\p{Ll})/u, (letter) => letter.toLowerCase())

const ONE_TIME = `(?:${PRINTED_NUMBER}\\s*(?:hours?|hrs?|h)\\b(?:\\s*(?:and\\s+)?${PRINTED_NUMBER}\\s*(?:minutes?|mins?|m)\\b)?|${PRINTED_NUMBER}\\s*(?:minutes?|mins?)\\b)`
const TIME_RANGE = new RegExp(
  `(${ONE_TIME}|${PRINTED_NUMBER})\\s*(?:to|-|–|—)\\s*(${ONE_TIME})`,
  'gi',
)
const isWholeQuarters = (minutes: number) => minutes % 15 === 0

function minutesOfTime(text: string, unitOf = text): number {
  const read = (unit: string) => {
    const found = new RegExp(`(${PRINTED_NUMBER})\\s*(?:${unit})\\b`, 'i').exec(text)
    return found ? readNumber(found[1].replace(/\s/g, '')) : 0
  }
  const minutes = read('hours?|hrs?|h') * 60 + read('minutes?|mins?|m')
  return minutes || readNumber(text.trim().replace(/\s/g, '')) * (/h/i.test(unitOf) ? 60 : 1)
}

/** One way to write how long: "90 min to 2 hr 30 min" is "1½ to 2½ hours", "10–15 min" is "10 to 15 min". */
export function tidyTime(text: string): string {
  const hours = (minutes: number) => formatQuantity(minutes / 60)
  return tidyFractions(text)
    .replace(TIME_RANGE, (all, from: string, to: string) => {
      const [low, high] = [minutesOfTime(from, to), minutesOfTime(to)]
      if (!(low > 0 && high > low)) return all
      if (high >= 90 && low >= 30 && isWholeQuarters(low) && isWholeQuarters(high)) return `${hours(low)} to ${hours(high)} hours`
      return high < 120 ? `${formatQuantity(low)} to ${formatQuantity(high)} min` : all
    })
    .replace(new RegExp(ONE_TIME, 'gi'), (all, at: number, whole: string) => {
      // Part of a range that is already right: "1½ to 2½ hours".
      if (/(?:to|-|–)\s*$/i.test(whole.slice(0, at))) return all
      const minutes = minutesOfTime(all)
      if (/h/i.test(all)) return isWholeQuarters(minutes) ? `${hours(minutes)} ${minutes > 60 ? 'hours' : 'hour'}` : all
      return `${formatQuantity(minutes)} min`
    })
}
