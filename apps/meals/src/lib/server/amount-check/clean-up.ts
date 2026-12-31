/**
 * What the clean-up of July 26, 2026 did to an ingredient line.
 *
 * `apps/recipes/scripts/normalize-ingredients.ts` rebuilt every saved line and took out an opening
 * that was written twice ("¼ cup ¼ cup oil"). It also took the first 1 out of "1 1/2 pounds",
 * because "1/2 pounds" starts with a 1 again. This is a frozen copy of that rule. It is only used
 * to test whether a line could have become what is saved now. Never use it to change a recipe.
 */

/** The last run ended just before this. Recipes added later were never touched. */
export const CLEANED_UP_AT = '2026-07-26T09:30:00.000Z'

export const tidy = (text: unknown): string =>
  (typeof text === 'string' ? text : typeof text === 'number' ? String(text) : '')
    .replace(/\s+/g, ' ')
    .trim()

/** The line as it was before the clean-up, from an ingredient that never went through it. */
export function writtenLine(item: { amount?: unknown; name?: unknown }): string {
  const amount = tidy(item.amount)
  const name = tidy(item.name)
  if (!name || !amount) return name || amount
  return name.toLowerCase().startsWith(amount.toLowerCase()) ? name : `${amount} ${name}`
}

export function asCleanedUp(line: string): string {
  const hasDigit = /\d|[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/

  for (let cut = Math.floor(line.length / 2); cut >= 2; cut--) {
    const head = line.slice(0, cut).trim()
    if (!head || !hasDigit.test(head)) continue
    const rest = line.slice(cut).trim()
    if (rest.toLowerCase().startsWith(head.toLowerCase())) return rest
  }

  const words = line.split(/\s+/)
  for (let take = Math.min(6, Math.floor(words.length / 2)); take >= 2; take--) {
    const head = words.slice(0, take).join(' ')
    if (!hasDigit.test(head)) continue
    for (let at = take + 1; at <= take + 3 && at + take <= words.length; at++) {
      const again = words.slice(at, at + take).join(' ')
      if (again.toLowerCase() === head.toLowerCase()) return words.slice(at).join(' ')
    }
  }
  return line
}
