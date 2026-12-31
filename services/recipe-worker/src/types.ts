import type { GoogleGenAI } from '@google/genai'
import type OpenAI from 'openai'
import type { CookingLayout, IngredientItem, RecipeDoc, RecipeIndexEntry } from '@emilio/culinary'
import type { Recipe, ShoppableIngredient } from '../../../apps/recipes/src/lib/types'

export type { Recipe, ShoppableIngredient }
export type { GoogleGenAI }
export type { OpenAI }

/**
 * The Firestore operations the jobs need, as an interface so the orchestration in jobs.ts can be
 * unit-tested against an in-memory fake — the real implementation (firestore-store.ts) wraps
 * firebase-admin with transactional claims.
 *
 * "Claim" is transactional: it flips a `pending` doc to `processing` and returns its payload only
 * if it was still `pending` at read time, so two workers (or a retrying listener) can't both run
 * the same job. A `null` return means someone/something else already claimed it — skip.
 */
export interface WorkerStore {
  // --- Grocery (`grocery_lists` docs; queue field: `status`) ---
  /** Returns the payload stored on the pending doc, or null if not claimable. The Cloudflare
   * cutover writes `inputRecipes`/`inputRecipeIds` onto the pending doc since the async worker —
   * unlike the original request — doesn't otherwise have them. */
  claimGrocery(listId: string): Promise<GroceryJobPayload | null>
  writeGroceryProgress(listId: string, progress: number, message: string): Promise<void>
  /** `sourceRecipeIds` is the finished list's signature. The implementation folds the cook's
   * ticked-off, deleted and hand-added items back onto the generated result rather than
   * overwriting them. */
  completeGrocery(
    listId: string,
    ingredients: ShoppableIngredient[],
    sourceRecipeIds: string[],
  ): Promise<void>
  failGrocery(listId: string, message: string): Promise<void>

  // --- Photo import (`import_jobs` docs; queue field: `status`) ---
  /** Returns the job's photo keys and owner, or null if not claimable. */
  claimImport(jobId: string): Promise<ImportJobPayload | null>
  /** Stores the parsed recipe ON THE JOB — never in `recipes`. A recipe is created only when the
   * user reviews and accepts it, which is what keeps unreviewed transcription out of the
   * library. Also bumps the batch's counters, which drive the badge. */
  completeImport(jobId: string, result: ImportJobResult): Promise<void>
  failImport(jobId: string, message: string): Promise<void>

  // --- Recipe normalization (`recipes` docs; queue field: `normalizationStatus`) ---
  claimRecipeNormalization(recipeId: string): Promise<NormalizeJobPayload | null>
  completeRecipeNormalization(
    recipeId: string,
    result: NormalizeRecipeResult,
  ): Promise<void>
  failRecipeNormalization(recipeId: string, message: string): Promise<void>

  // --- Reaper: flip docs stuck in `processing` past the deadline to `error`. Returns count. ---
  reapStuckGrocery(deadlineMs: number, now: number): Promise<number>
  reapStuckImports(deadlineMs: number, now: number): Promise<number>
  reapStuckNormalizations(deadlineMs: number, now: number): Promise<number>
}

/** What a pending `grocery_lists` doc carries into the worker. */
export interface GroceryJobPayload {
  recipes: Recipe[]
  /** The set the client asked for — stamped onto the finished list as its signature. */
  sourceRecipeIds: string[]
}

/**
 * What a pending `import_jobs` doc carries into the worker. Written by the Cloudflare enqueue
 * endpoint; the worker only ever reads these three fields.
 */
export interface ImportJobPayload {
  batchId: string
  createdBy: string
  /** Storage object keys, as returned by `POST /api/uploads`. More than one only for a manually
   * grouped multi-page spread, in page order. */
  photoKeys: string[]
}

/** What the worker writes back on success. */
export interface ImportJobResult {
  /** The model's structured recipe fields — no id, createdBy or timestamps yet. */
  parsedRecipe: Record<string, unknown>
  /** Set when the page's instructions never transcribed but the ingredients did. */
  partialFailure?: 'instructions'
}

/** What a pending `recipes` doc carries into background normalization. */
export interface NormalizeJobPayload {
  id: string
  familyId?: string
  createdBy?: string
  title?: string
  sourceText?: string
  ingredients?: IngredientItem[]
  ingredientGroups?: RecipeDoc['ingredientGroups']
  steps?: string[]
  stepGroups?: RecipeDoc['stepGroups']
  cookingLayout?: CookingLayout
  servings?: number
  prepTime?: number
  cookTime?: number
  equipment?: string[]
  tags?: string[]
  thumbUrl?: string
  images?: string[]
  finishedImage?: string
  sourceImage?: string
  createdAt?: string
  updatedAt?: string
}

/** Non-destructive normalization output persisted onto `recipes/{recipeId}` + `meta/recipeIndex`. */
export interface NormalizeRecipeResult {
  familyId?: string
  cookingLayout: CookingLayout
  suggestedTitle?: string
  indexEntry?: Partial<RecipeIndexEntry>
  /** `recipeContentFingerprint` of the claimed recipe, to notice edits made since. */
  contentBefore?: string
}

/** Matches `formatRecipeCore` in `@emilio/culinary`. */
export type NormalizeRecipe = (
  gemini: GoogleGenAI,
  input: {
    title?: string
    sourceText?: string
    ingredients?: Array<{ name: string; amount?: string; original?: string }>
    steps?: string[]
    servings?: number
    knownMinutes?: number
  },
  opts: { timeoutMs: number; externalSignal?: AbortSignal },
) => Promise<{ cookingLayout: CookingLayout; suggestedTitle?: string }>

/** One photo's bytes, as `parse-photo-core` wants them. */
export interface PhotoSource {
  mimeType: string
  data: string
}

/** Reads photo bytes out of Firebase Storage by object key, in the order given. */
export type FetchPhotos = (keys: string[]) => Promise<PhotoSource[]>

/** Matches `parsePhotosToRecipe` in apps/recipes/.../parse-photo-core.ts. */
export type ParsePhotos = (
  client: OpenAI,
  photos: PhotoSource[],
  opts: { externalSignal?: AbortSignal },
) => Promise<Record<string, unknown>>

/** Matches `computeGroceryList` in apps/recipes/.../grocery-core.ts. */
export type ComputeGrocery = (
  gemini: GoogleGenAI,
  recipes: Recipe[],
  opts: {
    timeoutMs: number
    onProgress?: (update: { progress: number; message: string }) => void | Promise<void>
    externalSignal?: AbortSignal
  },
) => Promise<unknown[]>

/** Outcome of attempting one job — used only for logging/metrics; never throws to the caller. */
export type JobOutcome = 'done' | 'skipped' | 'failed'
