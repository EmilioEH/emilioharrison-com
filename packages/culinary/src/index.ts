export type {
  UnitFamily,
  IngredientItem,
  StructuredIngredient,
  IngredientGroupRange,
  StepGroupRange,
  StepSegment,
  CookingStep,
  StepUse,
  RecipeAbout,
  StepPhase,
  IngredientGroupLayout,
  CookingLayout,
  NormalizationStatus,
  RecipeDoc,
  RecipeIndexEntry,
  RecipeIndexDoc,
  DayKey,
  PlannedMeal,
  WeeklyPlanDoc,
  GrocerySourceBreakdown,
  GroceryItem,
  GroceryListDoc,
  HouseholdDoc,
  DietaryCategory,
} from './types'

export {
  normalizeUnit,
  convert,
  bestDisplayUnit,
  formatQuantity,
  unitLabel,
  canCombine,
} from './units'
export { ingredientKey } from './ingredient-names'
export { ingredientFromLine, parseIngredientLine, withMeasuredIngredients } from './ingredient-parse'
export { gramsForIngredient, weightText } from './ingredient-weights'
export { scaleIngredient, servingsFactor, roundQuantity } from './servings-scale'

export { DEFAULT_AISLE_ORDER, classifyAisle } from './aisles'
export { DEFAULT_PANTRY_STAPLES, isPantryStapleItem } from './pantry-staples'
export { DIETARY_CATEGORIES, canCheckDiet, matchDietaryExclusions } from './dietary-exclusions'
export {
  PROTEIN_OPTIONS,
  normalizeProtein,
  matchesProteinFilter,
  sortProteinOptions,
  type ProteinOption,
} from './proteins'
export {
  COOKING_LAYOUT_SCHEMA,
  parseStepMarkup,
  formatStepMarkup,
  scaleStepSegments,
} from './cooking-layout'
export {
  listStepIngredients,
  type StepIngredientUse,
  type StepWithIngredients,
} from './step-ingredients'
export {
  findAddedDetails,
  findLostDetails,
  findTimeWords,
  isTipFromRecipe,
  sharedWords,
} from './recipe-fidelity'
export type { NormalizeRecipeInput } from './normalize-recipe-core'
export { readGeminiCall, type GeminiCallReport, type GeminiSettings } from './gemini-call'
export { usableGroceryItems } from './grocery-items'
export { consolidateGroceryList, mergeGroceryItemsByKey } from './consolidate-grocery'
export {
  computeGroceryPlanSignature,
  extractScaledRecipeLines,
  generateStoreGroceryList,
  isGroceryListFreshForPlan,
  nameForStoreCount,
  readableAmountText,
  storeRowsToGroceryItems,
  tidyGeneratedStoreRows,
  type GeneratedStoreRow,
} from './smart-grocery-core'
export { GEMINI_TEXT_MODEL, createGeminiClient, normalizeRecipeCore } from './normalize-recipe-core'
export {
  UNREADABLE_MARK,
  readRecipePhotosCore,
  type PhotoPageProblem,
  type RecipePhoto,
  type RecipePhotosResult,
} from './read-photos-core'
export { buildRecipeIndexEntry } from './recipe-index'
export { isLayoutWrittenByPerson, recipeContentFingerprint } from './recipe-content'
export { assertSafeExternalUrl } from './url-safety'
export { formatForCooking, type FormatResult } from './cooking-format-core'
export {
  formatRecipeCore,
  toCookingLayout,
  aboutRecipe,
  FORMAT_VERSION,
  isCookingFormat,
  stepSentence,
} from './cooking-format-layout'
export { ingredientText, knownMinutes } from './recipe-content'
export { scaleAmount, tidyAmount, tidyTime, tidyTool } from './format-text'
export { SAME_FOOD } from './food-names'
export { baseForm, plain, splitWords, type Word } from './word-forms'
