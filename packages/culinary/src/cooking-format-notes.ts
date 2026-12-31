import { HAS_JOB, IS_JOB } from './cooking-format-split'

/**
 * Many recipes end their numbered steps with making ahead, freezing, a bigger batch and where the
 * recipe came from. Those are for another day. They leave the steps before the AI sees them, and
 * the page shows them under the steps in the recipe's own words.
 *
 * Losing a real step is worse than showing a note as one. So anything that also cooks something,
 * or is the only step to name an ingredient, stays a step.
 *
 * No list of words finds every note. This takes out the plain ones, the AI points out the rest by
 * number, and `acceptNotes` checks those the same careful way.
 */

const any = (...parts: string[]) => `(?:${parts.join('|')})`
const DAYS = '(?:days?|weeks?|months?)'

/** What a label says before its colon: "Make ahead: ...", "Cook's note: ...", "Gluten-free option - ...". */
const LABEL_WORDS = any(
  'make[- ]ahead', 'making ahead', 'do[- ]ahead', String.raw`mak(?:e|ing)\b.{0,40}\bahead(?! of)`, 'prep(?:are)? ahead', 'advance prep(?:aration)?',
  'freez(?:e|er|ing)', 'fridge', 'refrigerator', 'reheat(?:ing)?', 'stor(?:e|age|ing)', 'leftovers?',
  'notes?', 'tips?', 'variations?', 'substitutions?', 'swaps?', 'serving suggestions?', 'suggestions?',
  'servings', '(?:prep|cook|total|active) time', 'high[- ]altitude', '(?:wine )?pairings?', 'scaling', 'short-?cut', 'get ahead',
  'nutrition(?:al)?(?: facts| information)?', 'per serving', 'calories', 'yields?', 'equipment', 'special equipment', 'did you know',
  '(?:original )?(?:recipe )?source', 'adapted from', 'recipe (?:from|by|courtesy of)', 'credit',
  '(?:slow cooker|crock-?pot|instant pot|pressure cooker|air fryer|grill|stovetop)(?: (?:method|version|option|directions|instructions))',
  '(?:gluten|dairy|nut|egg)[- ]free(?: (?:version|option))?', '(?:vegan|vegetarian)(?: (?:version|option))?',
  'for (?:a |an )?(?:double|triple|half|bigger|larger|smaller)(?: batch)?', 'to (?:double|halve)',
)
/** Up to three words may stand before it, as in "Chef's note" or "Storage and freezing tips". */
const LABEL = new RegExp(String.raw`^\W*(?:to )?(?:[\p{L}'’&-]+ ){0,3}?${LABEL_WORDS}(?![\p{L}])[^.:!?]{0,60}(?::|\s[-–—]\s)`, 'iu')
/** "Tip: the bowl" or "Note the time: ..." reads like a label, and isn't one. */
const NO_LABEL = /^\W*(?:note|tip|source|grill)\s+(?:the|that|how|if|in|out|it|until|for|them|any)\b/i
/** A sentence of its own, or the start of a line in capitals: "Storage. Keep airtight.", "DO AHEAD Cake can be...". */
const TITLE = new RegExp(
  String.raw`^\W*${any(String.raw`mak(?:e|ing)\b[^.!?]{0,40}\bahead(?! of)`, 'do ahead', 'freezing', 'reheating', 'storage', 'storing', 'leftovers', 'notes', 'tips', 'variations?', '(?:original )?(?:recipe )?source')}[^.!?]{0,30}(?:[.!?]|$)`,
  'i',
)
const CAPITALS = /^\W*(?:DO|MAKE)[- ]AHEAD\b/

/** Sentences that can only be a note, wherever they stand. */
const SAYS_NOTE = new RegExp(
  any(
    String.raw`^\W*to (?:make ahead|freeze|store|reheat|serve later)\b`,
    String.raw`^\W*(?:cover and |wrap and |tightly )*(?:store|refrigerate|freeze|chill|keep|reheat|save)\s+(?:any |the |your )?leftovers?\b(?! \p{L}+ (?:in|into|to|over))`,
    String.raw`^\W*(?:any )?leftovers?\s+(?:will |can |may |should )?(?:be |are )?(?:keep|stored?|refrigerated|frozen|reheat|last)`,
    String.raw`\b(?:can|may|could) (?:also )?be (?:\p{L}+ )?(?:made|prepared|prepped|assembled|baked|cooked|frozen|mixed|chopped|stored|kept|refrigerated)\b[^.;]*\b(?:ahead|in advance|(?:day|night) before|up to|months?|frozen)\b`,
    String.raw`\bcan (?:also )?be frozen\b`,
    String.raw`\byou can (?:also )?(?:make|prepare|prep|assemble|bake|cook|freeze|chop)\b[^.;]*\b(?:ahead|in advance|(?:day|night) before|months?)\b`,
    String.raw`\bfreezes? (?:very |really )?(?:well|beautifully|nicely|great)\b`,
    String.raw`\b(?:will keep|keeps|stays? fresh|will last)(?: well)?\b|^\W*good for \S+ (?:days?|weeks?|months?)\b|\bbetter the (?:next|second) day\b|\b(?:doubles|halves) (?:well|easily)\b`,
    String.raw`^\W*(?:recipe )?(?:slightly |lightly |loosely )?adapted from\b`,
    String.raw`^\W*recipe (?:by|from|courtesy|adapted|inspired)\b|^\W*(?:photos?|photography) by\b|^\W*(?:copyright|©)`,
    String.raw`^\W*(?:nutrition|per serving)\b`,
    String.raw`^\W*(?:makes|yields?|serves)(?: about| around)? \d[^.]*\.?$`,
    String.raw`^\W*if (?:frozen|making ahead|freezing)\b`,
    String.raw`^\W*(?:bake|cook|heat|fry|reheat|steam) (?:straight |directly )?from frozen\b`,
    String.raw`\b(?:leave|drop) (?:us |me )?a (?:comment|review|rating)\b|\bstar rating\b|\bdid you make this\b`,
  ),
  'iu',
)

const LINK = /\bhttps?:\/\/|\bwww\./i
/** How long it keeps. At the end of a recipe that is a note, unless the cook goes on afterwards. */
const KEEPS = new RegExp(
  any(
    String.raw`\b(?:keeps?|store[ds]?|refrigerated?|freeze|frozen|chill(?:ed)?)\b(?![^.;]*\b(?:at least|until|while|uncovered)\b)[^.;]*\b(?:up to|within)\b[^.;]*\b${DAYS}\b`,
    String.raw`\b(?:keeps?|store)\b[^.;]*\bfor\b[^.;]*\b(?:days?|weeks?|months?)\b`,
    String.raw`^\W*store\b[^.;]*\b(?:fridge|refrigerator|freezer|airtight|container|room temperature)\b`,
    String.raw`\b(?:days?|weeks?|months?) (?:ahead(?! of)|in advance)\b`,
    String.raw`\b(?:when|before) reheating\b`,
    String.raw`^\W*reheat\s+(?:in|on|over|at|for|gently|slowly|until)\b`,
    String.raw`\bthawed\b.*\bfrozen\b|\bfrom frozen\b`,
  ),
  'i',
)
/** Another day, also when the line goes on: "up to 2 days ahead. Warm it before assembling." */
const DAYS_AHEAD = new RegExp(String.raw`\b${DAYS} (?:ahead(?! of)|in advance)\b`, 'i')
const FREEZER_BAGS = /\bfreezer[- ]?(?:bags?|safe|containers?)\b/i
/** The recipe goes on: "refrigerate for up to 2 days, then slice and fry", "4 weeks before opening". */
const GOES_ON =
  /\b(?:and |, )?then (?!label|wrap|transfer|pack|place|freeze|store|reheat|thaw|refrigerate|bake as)\w+|\bbefore (?!(?:reheating|freezing|storing|packing|bringing)\b)\w+ing\b|\band serve\b|\buntil (?:firm|set|solid|thick|scoopable|ready)|\bstir in\b|\btoss with\b/i
const HAS_WAIT = /\b(?:hours?|minutes?|mins?|hrs?|overnight)\b/i

/** "For 70 tamales: 12 cups masa • 2 cups oil": another batch, with amounts and nothing to do. */
const AMOUNT = /[\d¼½¾⅓⅔⅛]\s*(?:cups?|tsp|tbsp|teaspoons?|tablespoons?|oz|ounces?|lbs?|pounds?|g|grams?|ml)\b/gi
const isBatch = (text: string) => /[•·|]/.test(text) && (text.match(AMOUNT) ?? []).length >= 3

const saysNote = (text: string) =>
  CAPITALS.test(text) || (!NO_LABEL.test(text) && (LABEL.test(text) || TITLE.test(text))) || SAYS_NOTE.test(text)
const endsAsNote = (text: string) =>
  saysNote(text) || DAYS_AHEAD.test(text) || LINK.test(text) || isBatch(text) || (!GOES_ON.test(text) && (KEEPS.test(text) || (FREEZER_BAGS.test(text) && !HAS_WAIT.test(text))))

// --- Headings in the whole text ---

const HEADING = new RegExp(String.raw`^\W*(?:[\p{L}'’&-]+ ){0,3}?${LABEL_WORDS}(?![\p{L}])`, 'iu')
const OTHER_HEADING = /^\W*(?:the )?(?:ingredients|directions?|instructions?|method|steps|preparation|to (?:make|serve|cook|assemble))\b/i
const plain = (text: string) => text.toLowerCase().replace(/^\W*\d+[.)]\s+/, '').replace(/[^\p{L}\d]+/gu, ' ').trim()

const usesFood = (text: string, food: string) => ` ${plain(text)} `.includes(` ${food}`)

/** The lines that stand under a heading such as "Make-ahead, freezing & notes" in the whole text. */
function underNoteHeadings(sourceText: string): string {
  const lines: string[] = []
  let isUnder = false
  for (const line of sourceText.split(/\n+/).map((one) => one.trim()).filter(Boolean)) {
    const isShort = line.split(/\s+/).length <= 9 && !/[.!?]$/.test(line) && !/^\W*\d/.test(line)
    if (isShort && !NO_LABEL.test(line) && HEADING.test(line)) isUnder = true
    else if (isShort && (line.endsWith(':') || OTHER_HEADING.test(line))) isUnder = false
    else if (isUnder) lines.push(plain(line))
  }
  return lines.join('\n')
}

/**
 * Takes the notes out, word for word. `foods` are the last words of the recipe's ingredients: a
 * line that is the only one to use an ingredient is part of the cooking, whatever it sounds like.
 */
export function splitNotes(
  steps: readonly string[],
  sourceText = '',
  foods: readonly string[] = [],
): { steps: string[]; notes: string[] } {
  const under = underNoteHeadings(sourceText)
  const isUnder = (text: string) => plain(text).length > 15 && under.includes(plain(text))
  // At the end of the recipe it only has to read like a note. Before that, it has to say so itself:
  // "Refrigerate for 2 days" may be how the dish is made.
  let end = steps.length
  // A line with nothing to do, like "Page 212", doesn't tell where the cooking ends.
  while (end > 1 && (endsAsNote(steps[end - 1]) || isUnder(steps[end - 1]) || !HAS_JOB.test(steps[end - 1]))) end--
  const isNote = steps.map((text, index) => (index >= end && endsAsNote(text)) || saysNote(text) || isUnder(text))

  for (const food of foods.map(plain).filter((one) => one.length > 2)) {
    const at = steps.flatMap((text, index) => (usesFood(text, food) ? [index] : []))
    if (at.length > 0 && at.every((index) => isNote[index])) isNote[at[0]] = false
  }
  // Never leave a recipe without steps, whatever its headings say.
  if (isNote.every(Boolean)) return { steps: [...steps], notes: [] }
  return { steps: steps.filter((_, index) => !isNote[index]), notes: steps.filter((_, index) => isNote[index]) }
}

/**
 * The steps the AI calls notes, by number. It is believed only where nothing is lost: not for a
 * step it also cooks from, the only step with an ingredient, or a job in the middle of the recipe.
 */
export function acceptNotes(
  numbers: readonly number[],
  steps: readonly string[],
  used: ReadonlySet<number>,
  foods: readonly string[],
): number[] {
  const called = new Set(numbers.filter((number) => number >= 1 && number <= steps.length && !used.has(number)))
  let lastStep = steps.length
  while (lastStep > 0 && called.has(lastStep)) lastStep--
  const names = foods.map(plain).filter((food) => food.length > 2)
  return [...called]
    .filter((number) => number > lastStep || saysNote(steps[number - 1]) || !IS_JOB.test(steps[number - 1]))
    .filter((number) =>
      names.every((food) => {
        const at = steps.flatMap((text, index) => (usesFood(text, food) ? [index + 1] : []))
        return !at.includes(number) || at.some((other) => !called.has(other))
      }),
    )
    .sort((a, b) => a - b)
}

/** True for a step the AI made from a note it read elsewhere in the recipe. */
export const isNoteStep = (step: { action: string; from: readonly number[]; uses: readonly unknown[] }): boolean =>
  step.from.length === 0 && step.uses.length === 0 && !NO_LABEL.test(step.action) && (HEADING.test(step.action) || saysNote(step.action))

/** Without how long something keeps: "up to 2 days ahead" is no time at the stove. */
export const withoutKeeping = (text = ''): string =>
  text
    .split(/(?<=[.!?;])\s+/)
    .filter((sentence) => !KEEPS.test(sentence) || GOES_ON.test(sentence))
    .join(' ')
    .replace(/\b(?:or |and |to )?up to \S+ (?:days?|weeks?|months?)\b/gi, '')
    // "4 hours to 2 days" is ready after 4 hours.
    .replace(/(\bhours?)\s*(?:to|-|–)\s*\S+ days?\b/gi, '$1')
