/**
 * Many recipes end their numbered steps with making ahead, freezing, a bigger batch and where the
 * recipe came from. Those are for another day. They leave the steps before the AI sees them, and
 * the page shows them under the steps in the recipe's own words.
 */

const NOTE_WORDS =
  String.raw`(?:make[- ]ahead|making ahead|do ahead|mak(?:e|ing)\b.{0,40}\bahead|freez(?:e|er|ing)|reheat(?:ing)?|re-heating|stor(?:e|age|ing)|leftovers?|notes?(?!\s+(?:the|that|how|if))|tips?(?!\s+(?:the|in|out|it))|variations?|substitutions?|(?:original )?(?:recipe )?source|adapted from|recipe from)`
/** "Freezing: ..." or "To reheat - ...". */
const NOTE_LABEL = new RegExp(String.raw`^\W*(?:to )?${NOTE_WORDS}\b[^.:!?]{0,60}(?::|\s[-–—]\s)`, 'i')
/** "Make the filling ahead. ..." "Freeze until firm. Serve." is cooking, so verbs don't count here. */
const NOTE_TITLE = /^\W*(?:mak(?:e|ing)\b[^.!?]{0,40}\bahead|do ahead|freezing|reheating|storage|storing|leftovers|notes|tips|variations?|(?:original )?(?:recipe )?source)\b[^.!?]{0,30}(?:[.!?]|$)/i
const NOTE_HEADING = new RegExp(String.raw`^\W*${NOTE_WORDS}\b`, 'i')
const OTHER_HEADING = /^\W*(?:the )?(?:ingredients|directions?|instructions?|method|steps|preparation|to (?:make|serve|cook|assemble))\b/i

const LINK = /\bhttps?:\/\/|\bwww\./i
const KEEPS =
  /\b(?:keeps?|store[ds]?|refrigerated?|freeze|frozen|chill(?:ed)?)\b(?![^.;]*\bat least\b)[^.;]*\b(?:up to|within)\b[^.;]*\b(?:days?|weeks?|months?)\b|\b(?:keeps?|store)\b[^.;]*\bfor\b[^.;]*\b(?:days?|weeks?|months?)\b|\b(?:days?|weeks?|months?) (?:ahead|in advance)\b|\b(?:to|when) reheat|\bfreezer[- ]?(?:bags?|safe|containers?)\b|\bthawed\b.*\bfrozen\b|\bfrom frozen\b/i
/** "For 70 tamales: 12 cups masa • 2 cups oil": another batch, with amounts and nothing to do. */
const AMOUNT = /[\d¼½¾⅓⅔⅛]\s*(?:cups?|tsp|tbsp|teaspoons?|tablespoons?|oz|ounces?|lbs?|pounds?|g|grams?|ml)\b/gi
const isBatch = (text: string) => /[•·|]/.test(text) && (text.match(AMOUNT) ?? []).length >= 3

const isLabelled = (text: string) => NOTE_LABEL.test(text) || NOTE_TITLE.test(text)
const isNote = (text: string) => isLabelled(text) || LINK.test(text) || KEEPS.test(text) || isBatch(text)

const plain = (text: string) => text.toLowerCase().replace(/^\W*\d+[.)]\s+/, '').replace(/[^\p{L}\d]+/gu, ' ').trim()

/** The lines that stand under a heading such as "Make-ahead, freezing & notes" in the whole text. */
function underNoteHeadings(sourceText: string): string {
  const lines: string[] = []
  let isUnder = false
  for (const line of sourceText.split(/\n+/).map((one) => one.trim()).filter(Boolean)) {
    const isShort = line.split(/\s+/).length <= 9 && !/[.!?]$/.test(line) && !/^\W*\d/.test(line)
    if (isShort && NOTE_HEADING.test(line)) isUnder = true
    else if (isShort && (line.endsWith(':') || OTHER_HEADING.test(line))) isUnder = false
    else if (isUnder) lines.push(plain(line))
  }
  return lines.join('\n')
}

/** Notes keep every word. A step that also cooks something stays a step. */
export function splitNotes(steps: readonly string[], sourceText = ''): { steps: string[]; notes: string[] } {
  const under = underNoteHeadings(sourceText)
  const isUnder = (text: string) => plain(text).length > 15 && under.includes(plain(text))
  // At the end of the recipe it only has to read like a note. Before that, it has to say so itself:
  // "Refrigerate for 2 days" may be how the dish is made.
  let end = steps.length
  while (end > 1 && (isNote(steps[end - 1]) || isUnder(steps[end - 1]))) end--
  const isKept = (text: string, index: number) => index < end && !isLabelled(text) && !isUnder(text)
  const kept = steps.filter(isKept)
  // Never leave a recipe without steps, whatever its headings say.
  if (kept.length === 0) return { steps: [...steps], notes: [] }
  return { steps: kept, notes: steps.filter((text, index) => !isKept(text, index)) }
}

/** True for a step the AI made from a note it read elsewhere in the recipe. */
export const isNoteStep = (step: { action: string; from: readonly number[]; uses: readonly unknown[] }): boolean =>
  step.from.length === 0 && step.uses.length === 0 && NOTE_HEADING.test(step.action)

/** Without how long something keeps: "up to 2 days ahead" is no time at the stove. */
export const withoutKeeping = (text = ''): string =>
  text
    .split(/(?<=[.!?;])\s+/)
    .filter((sentence) => !KEEPS.test(sentence))
    .join(' ')
    .replace(/\b(?:or |and )?up to \S+ (?:days?|weeks?|months?)\b/gi, '')
