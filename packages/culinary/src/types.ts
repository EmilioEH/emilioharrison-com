import type { UnitFamily } from './units'

export type { UnitFamily }

/**
 * Canonical ingredient line shared across `apps/meals`, `services/recipe-worker`,
 * and legacy `apps/recipes` documents.
 */
export interface IngredientItem {
  id?: string
  name: string
  amount: string
  prep?: string
  /** Numeric quantity; absent when the line has no readable number. */
  quantity?: number
  /** Canonical unit id from `units.ts`; absent when the unit wasn't recognised. */
  unit?: string
  /** Package size, conversion or aside the line carried (e.g. `15-ounce`). */
  note?: string
  /** The printed line, verbatim. Never rewritten. */
  original?: string
  group?: string
  aisle?: string
  isOptional?: boolean
  /** The recipe's own weight, when it isn't the one from the USDA table. Shown, never bought by. */
  weight?: string
  /** The part of this same recipe that makes it. It isn't something to buy. */
  madeIn?: string
}

export interface StructuredIngredient {
  original: string
  name: string
  amount: number
  unit: string
  category: string
  sourceRecipeIds?: string[]
}

export interface IngredientGroupRange {
  header: string
  startIndex: number
  endIndex: number
}

export interface StepGroupRange {
  header: string
  startIndex: number
  endIndex: number
}

export type StepSegment =
  | { type: 'text'; value: string }
  | {
      type: 'amount'
      value: string
      quantity?: number
      unit?: string
      family?: UnitFamily
    }
  | { type: 'cue'; value: string }

/** One bold line under a step: "2 tbsp olive oil". */
export interface StepUse {
  /** `id` of the ingredient. Absent for something made earlier in the recipe. */
  item?: string
  name: string
  amount?: string
  /** Only on prep steps: "finely chop". */
  prep?: string
}

export interface CookingStep {
  leadIn: string
  /** The whole step as plain text, also when it is saved in the cooking format below. */
  segments: StepSegment[]
  techniqueNote?: string
  /** The cooking format: a short command, what goes in, for how long, and the rest in small text. */
  action?: string
  uses?: StepUse[]
  when?: string
  time?: string
  detail?: string
  /** The recipe's own sentences, shown where the AI's version could not be trusted. */
  ownWords?: string
}

export interface StepPhase {
  title: string
  /** Set when these steps are done during a wait: "2½ hours". */
  during?: string
  steps: CookingStep[]
}

/** What the cooking format knows about the recipe as a whole. */
export interface RecipeAbout {
  /** What it makes, when that isn't a number of people: "tamales". */
  makesOf?: string
  /** `totalMinutes` was worked out from the steps. It is shown as "about". */
  isTotalWorkedOut?: boolean
  /** Things the recipe itself leaves out: "The recipe doesn't say when to cook the bacon." */
  gaps?: string[]
  /** Making ahead, freezing, other batches and where it came from, in the recipe's own words. */
  notes?: string[]
  /** Which version of the format made it. None means the first one. */
  version?: number
}

export interface IngredientGroupLayout {
  label: string
  items: IngredientItem[]
  /**
   * Only on the first group. The database rules allow no new fields on the layout itself, and
   * check nothing inside the groups.
   */
  about?: RecipeAbout
}

export interface CookingLayout {
  activeMinutes?: number
  totalMinutes?: number
  servings?: number
  equipment: string[]
  tags: string[]
  allergens: string[]
  ingredientGroups: IngredientGroupLayout[]
  stepPhases: StepPhase[]
}

export type NormalizationStatus = 'idle' | 'pending' | 'processing' | 'complete' | 'error'

export interface RecipeDoc {
  id: string
  familyId?: string
  createdBy?: string
  title: string
  subtitle?: string
  description?: string
  servings?: number
  prepTime?: number
  cookTime?: number
  equipment?: string[]
  tags?: string[]
  dietary?: string[]
  protein?: string
  mealType?: string
  dishType?: string
  cuisine?: string
  difficulty?: 'Easy' | 'Medium' | 'Hard'
  ingredients?: IngredientItem[]
  structuredIngredients?: StructuredIngredient[]
  ingredientGroups?: IngredientGroupRange[]
  steps?: string[]
  stepGroups?: StepGroupRange[]
  sourceUrl?: string
  sourceLabel?: string
  sourceText?: string
  sourceImage?: string
  finishedImage?: string
  images?: string[]
  thumbUrl?: string
  normalizationStatus?: NormalizationStatus
  normalizationError?: string
  normalizedAt?: string
  normalizationClaimedAt?: string
  cookingLayout?: CookingLayout
  createdAt?: string
  updatedAt?: string
}

export interface RecipeIndexEntry {
  id: string
  title: string
  thumbUrl?: string
  imageUrl?: string
  protein?: string | null
  activeMinutes?: number
  totalMinutes?: number
  equipment: string[]
  tags: string[]
  ingredientNames: string[]
  allergens: string[]
  hasCookingLayout: boolean
  normalizationStatus: NormalizationStatus
  updatedAt: string
}

export interface RecipeIndexDoc {
  lastSyncedAt: string
  recipes: Record<string, RecipeIndexEntry>
}

export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface PlannedMeal {
  recipeId: string
  day?: DayKey | null
  servingsMultiplier: number
  isCooked: boolean
  addedAt: string
}

export interface WeeklyPlanDoc {
  weekStartDate: string
  updatedAt: string
  meals: PlannedMeal[]
}

export interface GrocerySourceBreakdown {
  recipeId: string
  recipeTitle: string
  amountText: string
}

export interface GroceryItem {
  key: string
  name: string
  displayName: string
  aisle: string
  quantity?: number
  unit?: string
  family?: UnitFamily
  amountText: string
  sourceRecipeIds: string[]
  sourceBreakdown: GrocerySourceBreakdown[]
  isPantryStaple: boolean
  pantrySweepReviewed: boolean
  isPantrySkipped: boolean
  isChecked: boolean
  isManual: boolean
  isStoreOptimized?: boolean
  planSignature?: string
  addedDeltaText?: string
  updatedAt?: string
}

export interface GroceryListDoc {
  weekStartDate: string
  updatedAt: string
  itemsByKey: Record<string, GroceryItem>
}

export interface HouseholdDoc {
  id: string
  name: string
  members: string[]
  createdBy: string
  createdAt: string
  lastUpdated?: string
  dietaryExclusions: string[]
  aisleOrder: string[]
  pantryStaples: string[]
}

export interface DietaryCategory {
  id: string
  label: string
  keywords: readonly string[]
}
