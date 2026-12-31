import type { Row } from './amount-check.svelte'
import type { Choice, Level } from './types'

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

export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

/** The list as plain text, to paste into a chat. */
export function listAsText(rows: readonly Row[], summary: string): string {
  const levels: Level[] = ['sure', 'likely', 'unclear']
  const parts = levels.map((level) => {
    const lines = rows
      .filter((row) => row.level === level)
      .map((row) => {
        const choice = CHOICES.find(({ value }) => value === row.choice)?.label ?? 'no answer'
        return [`- ${row.recipe.title}: ${row.food}: ${row.now} -> ${row.was} [${choice}]`, ...row.reasons.map((r) => `    ${r}`)].join('\n')
      })
    return [`${LEVEL_WORDS[level]} (${lines.length})`, ...lines].join('\n')
  })
  return ['Our Table, amounts that may have lost a number', summary, ...parts].join('\n\n')
}
