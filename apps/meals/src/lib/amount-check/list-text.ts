import type { Row } from './amount-check.svelte'
import type { Fix, PhotoReading } from './types'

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
  const toFix = rows.filter((row) => row.why)
  const right = rows.filter((row) => !row.why && row.photo?.says === 'now')
  const open = rows.filter((row) => !toFix.includes(row) && !right.includes(row))
  const part = (title: string, some: readonly Row[]) =>
    [
      `${title} (${some.length})`,
      ...some.map((row) =>
        [
          `- ${row.recipe.title}: ${row.food}: ${row.now} -> ${row.was}${row.choice === 'leave' ? ' [Leave it]' : ''}`,
          ...[...row.reasons, ...(row.photo ? [photoText(row.photo)] : [])].map((reason) => `    ${reason}`),
          ...(row.hasNoSource ? ['    No photo or web page to look at.'] : []),
        ].join('\n'),
      ),
    ].join('\n')
  const fixed = fixes.flatMap(({ title, items }) => items.map(({ food, now, was }) => `- ${title}: ${food}: ${now} -> ${was}`))
  return [
    'Our Table, amounts that may have lost a number',
    summary,
    part('To fix', toFix),
    part('Not sure', open),
    part('Right on the photo', right),
    [`Fixed already (${fixed.length})`, ...fixed].join('\n'),
  ].join('\n\n')
}
