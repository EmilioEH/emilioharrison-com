import { parseStepMarkup, type StepSegment } from '@emilio/culinary'
import { splitOpening } from './cooking-steps'
import type { EditStepInput } from './recipe-mutations'

const FRACTION = '[¼½¾⅓⅔⅛⅜⅝⅞]'
const NUMBER = `(?:\\d+\\s?${FRACTION}|\\d+\\s+\\d+/\\d+|\\d+/\\d+|\\d+(?:\\.\\d+)?|${FRACTION})`
// Pints and quarts are left out: in a step they usually name a pot ("a 2 quart dish").
const UNIT =
  '(?:teaspoons?|tsps?|tablespoons?|tbsps?|cups?|ounces?|oz|pounds?|lbs?|grams?|kilograms?|kg|g|milliliters?|ml|cloves?|sprigs?|pinch(?:es)?|cans?)'
const AMOUNT = new RegExp(`(?<![\\w./-])${NUMBER}\\s?${UNIT}\\b(?!-)`, 'giu')

const plain = (segments: readonly StepSegment[]) => segments.map((part) => part.value).join('')

/** A step as she reads and edits it: her own words, with none of the marks the app keeps in them. */
export function stepToText(step: Pick<EditStepInput, 'leadIn' | 'markup'>): string {
  const { opening, segments } = splitOpening(step.leadIn, parseStepMarkup(step.markup))
  return `${opening}${plain(segments)}`.trim()
}

/**
 * Turns an edited step back into what the app saves. A step nobody touched stays exactly as it was.
 * In a changed one, amounts are marked again, so they still follow the number of people.
 */
export function textToStep(
  text: string,
  before: Pick<EditStepInput, 'leadIn' | 'markup'> = { leadIn: '', markup: '' },
): Pick<EditStepInput, 'leadIn' | 'markup'> {
  const words = text.trim()
  if (words === stepToText(before)) return { leadIn: before.leadIn, markup: before.markup }

  const old = parseStepMarkup(before.markup)
  const { opening } = splitOpening(before.leadIn, old)
  const keepsOpening = opening !== '' && words.toLowerCase().startsWith(opening.toLowerCase())
  // A label the app puts in front ("Coat the chicken.") is saved apart from the sentence.
  const labelInFront = keepsOpening && !plain(old).startsWith(opening)
  const body = labelInFront ? words.slice(opening.length).trim() : words

  return { leadIn: keepsOpening && body ? before.leadIn : '', markup: markStep(body, old) }
}

/** Marks the amounts in a sentence, plus the "until golden" words that were marked before. */
export function markStep(text: string, before: readonly StepSegment[] = []): string {
  // Someone who types the marks themselves knows what they want.
  if (text.includes('{{')) return text

  const marks: Array<{ start: number; end: number; kind: 'amount' | 'cue' }> = []
  const free = (start: number, end: number) =>
    marks.every((mark) => end <= mark.start || start >= mark.end)

  for (const part of before) {
    if (part.type === 'text') continue
    for (let start = text.indexOf(part.value); start !== -1; ) {
      const end = start + part.value.length
      const whole = !/[\p{L}\p{N}./]/u.test((text[start - 1] ?? ' ') + (text[end] ?? ' ').replace('.', ' '))
      if (part.value.trim() && whole && free(start, end)) {
        marks.push({ start, end, kind: part.type })
        break
      }
      start = text.indexOf(part.value, start + 1)
    }
  }
  for (const match of text.matchAll(AMOUNT)) {
    const end = match.index + match[0].length
    if (free(match.index, end)) marks.push({ start: match.index, end, kind: 'amount' })
  }

  let out = ''
  let at = 0
  for (const mark of marks.sort((a, b) => a.start - b.start)) {
    const words = text.slice(mark.start, mark.end)
    out += text.slice(at, mark.start) + (mark.kind === 'amount' ? `{{${words}}}` : `*${words}*`)
    at = mark.end
  }
  return out + text.slice(at)
}
