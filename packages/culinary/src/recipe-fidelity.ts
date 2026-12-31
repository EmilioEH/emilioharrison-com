import type { CookingLayout } from './types'

/**
 * Checks an AI-formatted recipe against the recipe it came from.
 *
 * The AI's job is to put a recipe into our format, not to improve it. These checks catch what it
 * tends to make up: cooking tips, times and oven temperatures. They compare numbers and words, so
 * they can't notice an invented phrase inside a sentence ("until glossy").
 */

const FRACTIONS: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
}
const NUMBER_WORDS: Record<string, string> = {
  one: '1',
  two: '2',
  three: '3',
  four: '4',
  five: '5',
  six: '6',
  seven: '7',
  eight: '8',
  nine: '9',
  ten: '10',
  eleven: '11',
  twelve: '12',
  fifteen: '15',
  twenty: '20',
  thirty: '30',
  forty: '40',
  'forty-five': '45',
  fifty: '50',
  sixty: '60',
  ninety: '90',
}

const NUMBER = String.raw`(?:\d+\s+\d+\/\d+|\d+\/\d+|\d*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)`
const RANGE = String.raw`(${NUMBER})(?:\s*(?:to|or|and|-|–|—)\s*(${NUMBER}))?`
const TIME_UNIT = String.raw`(seconds?|secs?|minutes?|mins?|hours?|hrs?|h|days?|weeks?)`
const TIME = new RegExp(String.raw`${RANGE}\s*(?:more\s+|full\s+)?-?\s*${TIME_UNIT}\b`, 'gi')
const HOUR_AND_MINUTES = new RegExp(
  String.raw`(${NUMBER})\s*(?:hours?|hrs?|h)\s*(?:and\s+)?(${NUMBER})\s*(?:minutes?|mins?|m)\b`,
  'gi',
)
const TEMPERATURE = new RegExp(
  String.raw`${RANGE}\s*(?:°|º|degrees?\b|deg\b)\s*(f|c)?(?:ahrenheit|elsius)?`,
  'gi',
)

export function plainNumbers(text: string): string {
  return text
    .replace(/\b(?:half|1\/2|½) an? hour\b/gi, '30 minutes')
    .replace(/\b(?:an?|one) hour and a half\b/gi, '90 minutes')
    .replace(/\ban? (hour|minute|day|week)\b/gi, '1 $1')
    .replace(/\b[a-z]+(?:-five)?\b/gi, (word) => NUMBER_WORDS[word.toLowerCase()] ?? word)
}

function toNumber(raw: string): number {
  const text = raw.trim()
  const mixed = /^(\d+)\s+(\d+)\/(\d+)$/.exec(text)
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3])
  const simple = /^(\d+)\/(\d+)$/.exec(text)
  if (simple) return Number(simple[1]) / Number(simple[2])
  const glyph = text[text.length - 1]
  if (glyph in FRACTIONS) return Number(text.slice(0, -1) || 0) + FRACTIONS[glyph]
  return Number(text)
}

function secondsIn(unit: string): number {
  const u = unit.toLowerCase()
  if (u.startsWith('s')) return 1
  if (u.startsWith('m')) return 60
  if (u.startsWith('h')) return 3600
  return u.startsWith('d') ? 86_400 : 604_800
}

interface Found {
  shown: string
  values: number[]
}

export function readTimes(text: string): Found[] {
  const found: Found[] = []
  const rest = text.replace(HOUR_AND_MINUTES, (shown, hours: string, minutes: string) => {
    found.push({ shown: shown.trim(), values: [toNumber(hours) * 3600 + toNumber(minutes) * 60] })
    return ' '
  })
  for (const [shown, from, to, unit] of rest.matchAll(TIME)) {
    const size = secondsIn(unit)
    found.push({
      shown: shown.trim(),
      values: [from, to].filter(Boolean).map((n) => toNumber(n) * size),
    })
  }
  return found
}

const SPELLED = 'one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty|thirty|forty|forty-five'
const TIME_WORDS = new RegExp(
  String.raw`\b(?:half an hour|an? hour and a half|(?:an?|${SPELLED})\s+(?:more\s+)?(?:second|minute|hour|day)s?)\b|(?<![\d.])${HOUR_AND_MINUTES.source}|(?<![\d.])${TIME.source}`,
  'gi',
)

/** Where a sentence says how long, so the page can put it in bold: positions in `text`. */
export function findTimeWords(text: string): Array<{ start: number; end: number }> {
  return [...text.matchAll(TIME_WORDS)].map((match) => ({
    start: match.index,
    end: match.index + match[0].length,
  }))
}

function readTemperatures(text: string): Found[] {
  return [...text.matchAll(TEMPERATURE)].map(([shown, from, to]) => ({
    shown: shown.trim(),
    values: [from, to].filter(Boolean).map(toNumber),
  }))
}

function layoutText(layout: CookingLayout): string {
  return layout.stepPhases
    .flatMap((phase) => phase.steps)
    .map((step) =>
      [step.leadIn, step.segments.map((segment) => segment.value).join('')].join('. '),
    )
    .join('\n')
}

/** Times and temperatures in the formatted steps that the recipe itself never gives. */
export function findAddedDetails(layout: CookingLayout, source: string): string[] {
  const from = plainNumbers(source)
  const written = plainNumbers(layoutText(layout))
  const numbers = [...from.matchAll(new RegExp(NUMBER, 'g'))].map(([n]) => toNumber(n))
  const times = readTimes(from).flatMap((time) => time.values)
  const near = (a: number, b: number, slack: number) => Math.abs(a - b) <= slack

  const addedTimes = readTimes(written).filter(
    ({ values }) => !values.every((value) => times.some((known) => near(known, value, 1))),
  )
  const addedTemperatures = readTemperatures(written).filter(
    ({ values }) =>
      !values.every((value) =>
        numbers.some(
          (known) =>
            near(known, value, 0.5) ||
            // Recipes print 400°F as 200°C or 205°C, so a converted number has some room.
            (known >= 90 && near((known - 32) / 1.8, value, 7)) ||
            (known >= 90 && near(known * 1.8 + 32, value, 13)),
        ),
      ),
  )
  return [...new Set([...addedTimes, ...addedTemperatures].map(({ shown }) => shown))]
}

/**
 * Times and temperatures the recipe's steps give that the formatted steps never mention. Pass only
 * the steps: storage notes and headnotes are allowed to stay out of the format.
 */
export function findLostDetails(layout: CookingLayout, steps: string): string[] {
  const written = plainNumbers(
    [
      layoutText(layout),
      ...layout.stepPhases.flatMap((phase) => phase.steps.map((step) => step.techniqueNote ?? '')),
    ].join('\n'),
  )
  const given = plainNumbers(steps)
  const numbers = readTemperatures(written).flatMap((temperature) => temperature.values)
  const times = readTimes(written).flatMap((time) => time.values)
  const has = (known: number[], value: number, slack: number) =>
    known.some((other) => Math.abs(other - value) <= slack)

  const lostTimes = readTimes(given).filter(({ values }) => !values.every((v) => has(times, v, 1)))
  // "400°F (200°C)" counts as kept when either one is there.
  const lostTemperatures = readTemperatures(given).filter(
    ({ values }) =>
      !values.every(
        (v) => has(numbers, v, 0.5) || has(numbers, (v - 32) / 1.8, 7) || has(numbers, v * 1.8 + 32, 13),
      ),
  )
  return [...new Set([...lostTimes, ...lostTemperatures].map(({ shown }) => shown))]
}

const FILLER = new Set(
  (
    'this that these those with from into your them they will have been when then than the and for ' +
    'you can not but its it are was too also just very make makes made keep keeps sure step'
  ).split(' '),
)

function stems(text: string): string[] {
  return (text.toLowerCase().match(/\p{L}{3,}/gu) ?? [])
    .filter((word) => !FILLER.has(word))
    .map((word) => word.replace(/(?:ing|edly|ed|ly|es|s|e)$/, ''))
    .filter((word) => word.length > 1)
}

/** How much of what `text` says is also in `source`, from 0 to 1. Null when it says too little. */
export function sharedWords(text: string, source: string, minimumWords = 4): number | null {
  const words = [...new Set(stems(text))]
  if (words.length < minimumWords) return null
  const known = new Set(stems(source))
  return words.filter((word) => known.has(word)).length / words.length
}

/**
 * True when a tip says something the recipe itself says. AI tips stored before the AI was told to
 * stop adding them ("Avoid crowding the skillet") share few words with the recipe and fail this.
 */
export function isTipFromRecipe(tip: string, source: string): boolean {
  const words = [...new Set(stems(tip))]
  if (words.length === 0) return false
  const known = new Set(stems(source))
  const shared = words.filter((word) => known.has(word)).length
  if (shared / words.length < 0.7) return false

  const numbers = new Set(
    [...plainNumbers(source).matchAll(new RegExp(NUMBER, 'g'))].map(([n]) => toNumber(n)),
  )
  return [...plainNumbers(tip).matchAll(new RegExp(NUMBER, 'g'))].every(([n]) =>
    numbers.has(toNumber(n)),
  )
}
