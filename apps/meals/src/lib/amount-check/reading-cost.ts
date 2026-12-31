/** Reading can never cost more than this, all presses together. */
export const LIMIT_USD = 1
/** What one recipe with one photo takes, and each further photo of it: see `models` in read-photos.ts. */
const PER_RECIPE_USD = 0.004
const PER_PHOTO_USD = 0.004

export const expectedCost = (recipes: number, photos: number) => recipes * PER_RECIPE_USD + photos * PER_PHOTO_USD

export const inCents = (usd: number) => {
  const cents = Math.ceil(usd * 100 - 1e-9)
  return cents === 1 ? '1 cent' : `${cents} cents`
}
