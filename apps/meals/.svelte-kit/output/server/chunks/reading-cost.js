const CHECK_AT_ONCE = 20;
const LIMIT_USD = 1;
const PER_RECIPE_USD = 4e-3;
const PER_PHOTO_USD = 4e-3;
const expectedCost = (recipes, photos) => recipes * PER_RECIPE_USD + photos * PER_PHOTO_USD;
const inCents = (usd) => {
  const cents = Math.ceil(usd * 100 - 1e-9);
  return cents === 1 ? "1 cent" : `${cents} cents`;
};
export {
  CHECK_AT_ONCE as C,
  LIMIT_USD as L,
  expectedCost as e,
  inCents as i
};
