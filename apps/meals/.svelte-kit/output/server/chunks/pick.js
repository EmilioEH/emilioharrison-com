const PICK_COUNT = 5;
const MAX_SOURCE_CHARACTERS = 12e3;
const PICK_FIELDS = ["title", "ingredients", "ingredientGroups", "steps", "sourceText"];
const lengthOf = (recipe) => (recipe.sourceText ?? "").length + JSON.stringify([recipe.ingredients, recipe.steps]).length;
function canBeTested(recipe) {
  return Boolean(
    recipe.title?.trim() && (recipe.ingredients?.length ?? 0) >= 3 && (recipe.steps?.length ?? 0) >= 2 && lengthOf(recipe) <= MAX_SOURCE_CHARACTERS * 2 && (recipe.sourceText ?? "").length <= MAX_SOURCE_CHARACTERS
  );
}
const timesIn = (recipe) => ((recipe.steps ?? []).join(" ").match(/\d+\s*(?:minutes?|mins?|hours?|hrs?|seconds?|°|degrees)/gi) ?? []).length;
function suggestRecipes(all) {
  const left = all.filter(canBeTested).sort((a, b) => a.title.localeCompare(b.title) || a.id.localeCompare(b.id));
  const picks = [];
  const take = (why, score) => {
    if (picks.length >= PICK_COUNT) return;
    let best = null;
    let bestScore = 0;
    for (const recipe of left) {
      if (picks.some((pick) => pick.id === recipe.id || pick.title === recipe.title.trim())) continue;
      const value = score(recipe);
      if (value > bestScore) [best, bestScore] = [recipe, value];
    }
    if (best) picks.push({ id: best.id, title: best.title.trim(), why });
  };
  const size = (recipe) => recipe.ingredients?.length ?? 0;
  const tamales = (recipe) => /tamale/i.test(recipe.title) ? 1 + lengthOf(recipe) : 0;
  take("Hard: one of your tamale recipes", tamales);
  take("Hard: one of your tamale recipes", tamales);
  take("Long, with several parts", (r) => (r.ingredientGroups?.length ?? 0) > 1 ? size(r) : 0);
  take("Short and simple", (r) => size(r) >= 4 ? 1 / size(r) : 0);
  take("Lots of times and temperatures", timesIn);
  take("An everyday length", (r) => 1 / (1 + Math.abs(size(r) - 10)));
  while (picks.length < PICK_COUNT) {
    const before = picks.length;
    take("One more from your list", () => 1);
    if (picks.length === before) break;
  }
  return picks;
}
export {
  PICK_COUNT as P,
  PICK_FIELDS as a,
  canBeTested as c,
  suggestRecipes as s
};
