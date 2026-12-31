import "./cooking-format-core.js";
const MAX_RECIPE_PHOTOS = 6;
const photoProblemText = (photo, problem) => problem === "no_recipe" ? `${photo} doesn't show a recipe.` : `${photo} is too hard to read. Take it again in good light, with the page flat.`;
export {
  MAX_RECIPE_PHOTOS as M,
  photoProblemText as p
};
