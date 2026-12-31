import { SPECIAL_FORMS } from './food-names'

export interface Word {
  /** Small letters, no accents or apostrophes. */
  text: string
  /** Where it stands in what was written, so it can be shown in bold. */
  start: number
  end: number
}

export const plain = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\p{M}'’‘`]/gu, '')
    .toLowerCase()

/** Hyphens, "&" and other marks only stand between words. */
export function splitWords(text: string): Word[] {
  return [...text.matchAll(/[\p{L}\p{N}\p{M}]+(?:['’‘`][\p{L}\p{M}]+)*/gu)]
    .map((match) => ({
      text: plain(match[0]),
      start: match.index,
      end: match.index + match[0].length,
    }))
    .filter((word) => word.text !== '')
}

/** Only the plural is taken off. Other endings can change what a food weighs: whipping cream, whipped cream. */
export function singular(word: string): string {
  if (word.length < 4 || !word.endsWith('s') || /(?:ss|us|is)$/.test(word)) return word
  if (/(?:loa|lea|hal|cal|shel)ves$/.test(word)) return `${word.slice(0, -3)}f`
  if (word.length > 4 && word.endsWith('ies')) return `${word.slice(0, -3)}y`
  return word.slice(0, -1)
}

/** "Shredd" from "shredded" becomes "shred", but "grill" and "stuff" keep both letters. */
const undouble = (word: string) => word.replace(/([bcdgkmnprt])\1$/, '$1')

const special = new Map(Object.entries(SPECIAL_FORMS))
const cache = new Map<string, string>()

/**
 * One form for every way to write a word: loaf and loaves, berry and berries, roast and roasted. It
 * is only compared, never shown, so it doesn't have to be a word itself.
 */
export function baseForm(word: string): string {
  let form = cache.get(word)
  if (form === undefined) cache.set(word, (form = findBase(word)))
  return form
}

function findBase(word: string): string {
  let form = singular(word)
  const known = special.get(word) ?? special.get(form)
  if (known) return known
  if (/..ied$/.test(form)) form = `${form.slice(0, -3)}y`
  else if (/[aeiouy].*[^e]ed$/.test(form) && form.length > 4) form = undouble(form.slice(0, -2))
  else if (/[aeiouy].*ing$/.test(form) && form.length > 5) form = undouble(form.slice(0, -3))
  if (form.length > 4 && form.endsWith('ie')) form = `${form.slice(0, -2)}y`
  if (form.length > 3 && form.endsWith('e')) form = form.slice(0, -1)
  return form.length > 2 ? form.replace(/y$/, 'i') : form
}
