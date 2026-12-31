import { Type, type GoogleGenAI, type PartMediaResolutionLevel, type Schema, type ThinkingLevel } from '@google/genai'
import {
  createGeminiClient,
  normalizeUnit,
  parseIngredientLine,
  readGeminiCall,
  type GeminiCallReport,
  type GeminiSettings,
  type IngredientItem,
} from '@emilio/culinary'
import type { PhotoReading } from '$lib/amount-check/types'
import { tidy } from './clean-up'
import { isExactFood, isLooseFood, isSameAmount, measureOf, type Suspect } from './evidence'
import type { OpenedPhoto } from './photos'

/**
 * Reads the printed ingredient lines from the photos of a recipe's page.
 *
 * Two different models look, each on its own and with a different task: one copies the whole list,
 * the other finds the lines of the foods in question. Neither is told an amount, or that one is in
 * doubt. A small "1" before a fraction is easy to miss, so an answer only counts when both agree.
 */

interface Reader {
  /** Dollars per million tokens, from https://ai.google.dev/gemini-api/docs/pricing (Dec 28, 2026). */
  price: { input: number; output: number }
  settings: GeminiSettings & { maxOutputTokens: number }
}

const LIST_READER: Reader = {
  price: { input: 0.3, output: 2.5 },
  settings: {
    model: 'gemini-3.5-flash-lite',
    thinkingConfig: { thinkingLevel: 'MINIMAL' as ThinkingLevel },
    maxOutputTokens: 3_000,
  },
}
const LINE_READER: Reader = {
  price: { input: 1.5, output: 7.5 },
  settings: {
    model: 'gemini-helium',
    thinkingConfig: { thinkingLevel: 'LOW' as ThinkingLevel },
    maxOutputTokens: 3_000,
  },
}
/** A photo in the finest detail Google offers. */
const TOKENS_PER_PHOTO = 2_240
const PROMPT_TOKENS = 1_500
const TIMEOUT_MS = 60_000

const usd = ({ price }: Reader, input: number, output: number) =>
  (input * price.input + output * price.output) / 1_000_000

/** The most one recipe can cost, set aside before Google is called. */
export const mostItCanCost = (photos: number) =>
  [LIST_READER, LINE_READER].reduce(
    (sum, reader) =>
      sum + usd(reader, photos * TOKENS_PER_PHOTO + PROMPT_TOKENS, reader.settings.maxOutputTokens),
    0,
  )

/** The words of a food, with every number and unit taken out: a hint must not give an amount away. */
export function foodHint({ food, saved }: Suspect): string {
  const words = (text: string) =>
    tidy(text)
      .replace(/[\d¼-¾⅐-⅞⁄/%.]+/g, ' ')
      .split(/[\s-]+/)
      .filter((word) => /[a-z]/i.test(word) && !normalizeUnit(word.replace(/[(),;]/g, '')).id && !/^(plus|and|or)$/i.test(word))
      .join(' ')
      .replace(/^[\s,;)]+|[\s,;(]+$/g, '')
  return words(food) || words(saved)
}

const COPYING = [
  'Copy each line exactly as it is printed, with its amount, its unit and everything after it. Do not correct, round, convert or complete anything.',
  'Look closely at every number. Some amounts are a fraction alone, some are a whole number, and some are a whole number with a small fraction right behind it. Write what is there: 3/4, 3, or 3 3/4.',
  'Write [?] for a number you cannot make out. Never guess one.',
].join('\n')

const listPrompt = (title: string) =>
  [
    `The photos show the printed page of a recipe called "${title}".`,
    'Copy its list of ingredients, one entry for each line, in the order of the page. Leave out other recipes, the steps and the headings.',
    COPYING,
    'Return an empty list when the photos show no list of ingredients.',
  ].join('\n')

const linePrompt = (title: string, foods: readonly string[]) =>
  [
    `The photos show the printed page of a recipe called "${title}".`,
    'Find each food below in its list of ingredients, and copy every line of the list that has it. Do not use the steps.',
    COPYING,
    'Return one entry for each food, with its number. Leave `lines` empty when the list does not have it.',
    '',
    ...foods.map((food, index) => `${index + 1}. ${food}`),
  ].join('\n')

const LINES: Schema = { type: Type.ARRAY, items: { type: Type.STRING } }
const LIST_SCHEMA: Schema = { type: Type.OBJECT, properties: { lines: LINES }, required: ['lines'] }
const FOODS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    foods: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: { number: { type: Type.NUMBER }, lines: LINES },
        required: ['number', 'lines'],
      },
    },
  },
  required: ['foods'],
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(binary)
}

async function ask(
  gemini: GoogleGenAI,
  reader: Reader,
  photos: ReadonlyArray<{ mimeType: string; data: string }>,
  text: string,
  schema: Schema,
  onCall: (reader: Reader, call: GeminiCallReport) => void,
): Promise<unknown> {
  const { model, ...settings } = reader.settings
  const send = (level: string) =>
    gemini.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            ...photos.map((inlineData) => ({
              inlineData,
              mediaResolution: { level: level as PartMediaResolutionLevel },
            })),
            { text },
          ],
        },
      ],
      config: {
        ...settings,
        responseMimeType: 'application/json',
        responseSchema: schema,
        abortSignal: AbortSignal.timeout(TIMEOUT_MS),
      },
    })
  const response = await send('MEDIA_RESOLUTION_ULTRA_HIGH').catch((err: { status?: number }) => {
    // Google doesn't offer the finest detail for every model, and doesn't charge for saying no.
    if (err?.status !== 400) throw err
    return send('MEDIA_RESOLUTION_HIGH')
  })
  onCall(reader, readGeminiCall(response))
  return JSON.parse(response.text ?? '')
}

const asLines = (value: unknown): string[] =>
  (Array.isArray(value) ? value : [])
    .filter((line): line is string => typeof line === 'string')
    .map((line) => tidy(line).slice(0, 300))
    .filter(Boolean)
    .slice(0, 80)

export interface PagesRead {
  /** The whole list, as the first reader copied it. */
  list: string[]
  /** For each food asked about, the lines the second reader found. */
  found: string[][]
}

export async function readPages(
  photos: readonly OpenedPhoto[],
  title: string,
  foods: readonly string[],
  opts: {
    apiKey: string
    createGemini?: (apiKey: string) => Promise<GoogleGenAI>
    onCost: (usd: number) => void
  },
): Promise<PagesRead> {
  const gemini = await (opts.createGemini ?? createGeminiClient)(opts.apiKey)
  const pages = photos.map(({ mimeType, bytes }) => ({ mimeType, data: toBase64(bytes) }))
  const onCall = (reader: Reader, call: GeminiCallReport) => opts.onCost(usd(reader, call.inputTokens, call.outputTokens))
  // Both are waited for even when one fails, so that what was paid is known.
  const [list, found] = await Promise.allSettled([
    ask(gemini, LIST_READER, pages, listPrompt(title), LIST_SCHEMA, onCall),
    ask(gemini, LINE_READER, pages, linePrompt(title, foods), FOODS_SCHEMA, onCall),
  ])
  if (list.status === 'rejected') throw list.reason
  if (found.status === 'rejected') throw found.reason
  const { foods: entries } = (found.value ?? {}) as { foods?: Array<{ number?: unknown; lines?: unknown }> }
  return {
    list: asLines((list.value as { lines?: unknown } | null)?.lines),
    found: foods.map((_, index) =>
      asLines((Array.isArray(entries) ? entries : []).find((entry) => entry?.number === index + 1)?.lines),
    ),
  }
}

type Said = 'was' | 'now' | 'other' | 'both' | 'none'

const wordsOf = (text: string) =>
  text.toLowerCase().match(/[a-zà-ÿ]{3,}/g)?.map((word) => word.replace(/(?<=[^s])s$/, '')) ?? []

/** The lines of the copied list that are about this food. */
function linesAbout(suspect: Suspect, list: readonly string[], rows: readonly IngredientItem[]): string[] {
  const exact = list.filter((line) => isExactFood(parseIngredientLine(line).name, suspect.food))
  if (exact.length > 0) return exact
  const loose = list.filter((line) => isLooseFood(parseIngredientLine(line).name, suspect, rows))
  if (loose.length > 0) return loose
  const wanted = [...new Set(wordsOf(foodHint(suspect)))]
  const scored = list.map((line) => {
    const words = new Set(wordsOf(line))
    return { line, score: wanted.filter((word) => words.has(word)).length / (wanted.length || 1) }
  })
  const best = Math.max(0, ...scored.map(({ score }) => score))
  return best >= 0.6 ? scored.filter(({ score }) => score === best).map(({ line }) => line) : []
}

function whatItSays(suspect: Suspect, lines: readonly string[], rows: readonly IngredientItem[]): Said {
  if (lines.some((line) => line.includes('[?]'))) return 'both'
  const others = rows.filter((row, index) => index !== suspect.index && isExactFood(row.name, suspect.food)).map(measureOf)
  const said = lines.flatMap((line): Said[] => {
    const { quantity, unit } = parseIngredientLine(line)
    if (quantity === undefined) return []
    const measure = { quantity, ...(unit ? { unit } : {}) }
    if (isSameAmount(measure, suspect.now)) return ['now']
    // "1½ tsp salt" can also be the recipe's other line of salt.
    if (others.some((other) => other && isSameAmount(measure, other))) return []
    return [isSameAmount(measure, suspect.was) ? 'was' : 'other']
  })
  if (said.length === 0) return 'none'
  if (said.includes('was')) return said.includes('now') ? 'both' : 'was'
  return said.includes('now') ? 'now' : 'other'
}

const amountsIn = (lines: readonly string[]) =>
  lines
    .map((line) => parseIngredientLine(line))
    .filter(({ quantity }) => quantity !== undefined)
    .map(({ quantity, unit }) => `${quantity!.toFixed(2)} ${unit ?? ''}`)
    .sort()
    .join()

/** What the photos say about one amount. Two readers that differ leave it open. */
export function compareReading(
  suspect: Suspect,
  { list, found }: { list: readonly string[]; found: readonly string[] },
  rows: readonly IngredientItem[],
): PhotoReading {
  const inList = linesAbout(suspect, list, rows)
  const [a, b] = [whatItSays(suspect, inList, rows), whatItSays(suspect, found, rows)]
  const lines = [...found].slice(0, 4)
  if (a === 'none' && b === 'none') return { says: 'missing', lines: [] }
  if (a === b && (a === 'was' || a === 'now')) return { says: a, lines }
  if (a === b && a === 'other' && amountsIn(inList) === amountsIn(found)) return { says: 'other', lines }
  return { says: 'unsure', lines: lines.length > 0 ? lines : inList.slice(0, 4), ...(lines.length > 0 ? { second: inList.slice(0, 4) } : {}) }
}
