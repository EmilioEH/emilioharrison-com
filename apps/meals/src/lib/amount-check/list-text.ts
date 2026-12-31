import type { Row } from './amount-check.svelte'
import type { Choice, Fix, Level, PhotoReading } from './types'

export const LEVEL_WORDS: Record<Level, string> = {
  sure: 'Lost their number',
  likely: 'Probably lost it',
  unclear: 'Can’t tell',
}
export const CHOICES = [
  { value: 'fix', label: 'Put right' },
  { value: 'leave', label: 'Leave it' },
  { value: 'unsure', label: 'Not sure' },
] as const satisfies ReadonlyArray<{ value: Choice; label: string }>

const quoted = (lines: readonly string[]) => lines.map((line) => `“${line}”`).join(' and ')

/** What the photo of the page says, for the card and for the copied list. */
export function photoText({ says, lines, second }: PhotoReading): string {
  if (says === 'was') return `Its photo says ${quoted(lines)}, so the number was lost.`
  if (says === 'now') return `Its photo says ${quoted(lines)}, so the saved amount is right.`
  if (says === 'other') return `Its photo says ${quoted(lines)}. That is neither of the two.`
  if (says === 'missing') return 'The AI didn’t find this ingredient on the photo.'
  if (lines.length === 0) return 'The AI couldn’t make out this line on the photo.'
  return second?.length
    ? `Two readings of the photo differ: ${quoted(lines)}, or ${quoted(second)}. Look for yourself.`
    : `Only one of two readings found it on the photo: ${quoted(lines)}. Look for yourself.`
}

export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

/** The list as plain text, to paste into a chat. */
export function listAsText(rows: readonly Row[], fixes: readonly Fix[], summary: string): string {
  const levels: Level[] = ['sure', 'likely', 'unclear']
  const parts = levels.map((level) => {
    const lines = rows
      .filter((row) => row.level === level)
      .map((row) => {
        const choice = CHOICES.find(({ value }) => value === row.choice)?.label ?? 'no answer'
        return [`- ${row.recipe.title}: ${row.food}: ${row.now} -> ${row.was} [${choice}]`, ...row.reasons.map((r) => `    ${r}`), ...(row.photo ? [`    ${photoText(row.photo)}`] : []), ...(row.hasNoSource ? ['    No photo or web page to look at.'] : [])].join('\n')
      })
    return [`${LEVEL_WORDS[level]} (${lines.length})`, ...lines].join('\n')
  })
  const fixed = fixes.flatMap(({ title, items }) => items.map(({ food, now, was }) => `- ${title}: ${food}: ${now} -> ${was}`))
  parts.push([`Put right already (${fixed.length})`, ...fixed].join('\n'))
  return ['Our Table, amounts that may have lost a number', summary, ...parts].join('\n\n')
}
