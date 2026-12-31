import { UNREADABLE_MARK, type PhotoPageProblem } from '@emilio/culinary'

/** More than a long recipe needs, and still quick to send from a phone. */
export const MAX_RECIPE_PHOTOS = 6

export const photoProblemText = (photo: string, problem: PhotoPageProblem) =>
  problem === 'no_recipe'
    ? `${photo} doesn't show a recipe.`
    : `${photo} is too hard to read. Take it again in good light, with the page flat.`

/** Where to look before saving, when the AI couldn't make out some words. */
export function unreadableWordsNote(text: string): string | null {
  const count = text.split(UNREADABLE_MARK).length - 1
  if (count === 0) return null
  return count === 1
    ? `One word was hard to read. Look for ${UNREADABLE_MARK} below and fill it in.`
    : `${count} words were hard to read. Look for ${UNREADABLE_MARK} below and fill them in.`
}
