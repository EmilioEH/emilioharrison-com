import { singularize } from './ingredient-names'
import { formatQuantity } from './units'

/**
 * Words that never take a plural on a shopping list: you buy "3 celery" stalks or "2 garlic"
 * heads, never "3 celeries". Herbs, leafy greens and other mass nouns live here.
 */
const MASS_NOUNS = new Set([
  'celery',
  'garlic',
  'ginger',
  'cilantro',
  'parsley',
  'dill',
  'basil',
  'thyme',
  'rosemary',
  'mint',
  'oregano',
  'sage',
  'tarragon',
  'spinach',
  'kale',
  'arugula',
  'broccoli',
  'cauliflower',
  'lettuce',
  'rice',
  'bread',
  'cheese',
  'corn',
  'butter',
  'milk',
  'cream',
  'half-and-half',
  'broth',
  'stock',
  'flour',
  'sugar',
  'salt',
  'meat',
  'beef',
  'pork',
  'chicken',
  'turkey',
  'fish',
  'salmon',
  'tofu',
  'yogurt',
  'chard',
  'bok choy',
  'fennel',
  'asparagus',
  'chives',
  'greens',
  'oats',
  'quinoa',
  'pasta',
  'juice',
  'water',
  'wine',
  'vinegar',
  'oil',
])

function pluralize(word: string): string {
  if (/s$/i.test(word)) return word
  if (/leaf$/i.test(word)) return word.slice(0, -1) + 'ves' // bay leaf -> bay leaves
  if (/[^aeiou]y$/i.test(word)) return word.slice(0, -1) + 'ies' // berry -> berries
  if (/(ch|sh|x|z)$/i.test(word)) return word + 'es' // peach -> peaches
  if (/(tomato|potato)$/i.test(word)) return word + 'es'
  return word + 's'
}

/**
 * The name to print beside a bare count, agreeing with it: "1 lemon", "2 lemons", "2 chicken
 * breasts". Only the last word changes — it is the thing being counted ("chicken breast", "bell
 * pepper"). Mass nouns and parenthesised names are left alone.
 */
export function nameForCount(name: string, count: number): string {
  const text = String(name ?? '')
  const match = /^(.*?)([A-Za-zÀ-ÿ-]+)(\s*)$/.exec(text)
  if (!match || /[(),]/.test(text)) return text
  const [, head, last, tail] = match
  const lower = last.toLowerCase()
  if (MASS_NOUNS.has(lower) || MASS_NOUNS.has(text.toLowerCase().trim())) return text

  const singular = /leaves$/.test(lower) ? lower.replace(/leaves$/, 'leaf') : singularize(lower)
  const wanted = count > 1 ? pluralize(singular) : singular
  if (wanted === lower) return text
  // Keep the capital the name was written with: "Lemons" -> "Lemon".
  const cased =
    last[0] === last[0].toUpperCase() ? wanted[0].toUpperCase() + wanted.slice(1) : wanted
  return `${head}${cased}${tail}`
}

/**
 * A recipe amount as a cook writes it: "0.5 cup celery" -> "½ cup celery", "1.25 lb" -> "1¼ lb".
 * Only decimals change; everything else in the text is kept word for word.
 */
export function readableAmountText(text: string | null | undefined): string {
  return String(text ?? '').replace(/(?<![\d.])(\d*\.\d+)(?![\d.])/g, (raw) => {
    const value = Number(raw)
    return Number.isFinite(value) && value > 0 ? formatQuantity(value) : raw
  })
}
