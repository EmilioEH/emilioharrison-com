import { baseForm } from '@emilio/culinary'

const VOWELS = 'aeiouy'

/** How far off a word may be, by how long it is. Short words are too easily another word. */
const allowed = (length: number) => (length < 5 ? 1 : length < 8 ? 1.5 : 2)

/**
 * How many slips lie between two words. A letter doubled or not, a wrong vowel, or two letters
 * swapped are the usual slips, so they count for less.
 */
function slips(typed: string, word: string, stillTyping: boolean): number {
  const rows: number[][] = [Array.from({ length: word.length + 1 }, (_, j) => j)]
  for (let i = 1; i <= typed.length; i++) {
    const row = [i]
    const a = typed[i - 1]
    for (let j = 1; j <= word.length; j++) {
      const b = word[j - 1]
      const extra = a === typed[i - 2] ? 0.5 : 1
      const missed = b === word[j - 2] ? 0.5 : 1
      const wrong = a === b ? 0 : VOWELS.includes(a) && VOWELS.includes(b) ? 0.7 : 1
      row[j] = Math.min(rows[i - 1][j] + extra, row[j - 1] + missed, rows[i - 1][j - 1] + wrong)
      if (i > 1 && j > 1 && a === word[j - 2] && typed[i - 2] === b && a !== b) {
        row[j] = Math.min(row[j], rows[i - 2][j - 2] + 0.8)
      }
    }
    rows.push(row)
  }
  const last = rows[typed.length]
  // Half a word is compared with the beginning of the other one
  return stillTyping ? Math.min(...last.slice(typed.length - 1), Infinity) + 0.3 : last[word.length]
}

/** How far a typed word is from a real one, or null when it's too far to be a slip. */
export function typoCost(typed: string, word: string, stillTyping: boolean): number | null {
  const limit = allowed(typed.length)
  if (word.length < 3 || word.length < typed.length - 2) return null
  // People rarely miss the first letter
  const first = typed[0] === word[0] ? 0 : typed[0] === word[1] && typed[1] === word[0] ? 0 : 1
  if (first > 0 && typed.length < 6) return null
  let cost = Math.min(
    slips(typed, word, false),
    slips(baseForm(typed), baseForm(word), false) + (baseForm(word) === word ? 0 : 0.01),
  )
  if (stillTyping && typed.length > 4 && word.length > typed.length) {
    const half = slips(typed, word, true)
    if (half <= 1) cost = Math.min(cost, half)
  }
  cost += first * 0.5
  return cost <= limit ? cost : null
}
