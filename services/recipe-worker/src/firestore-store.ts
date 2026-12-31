import { initializeApp, cert, getApps } from 'firebase-admin/app'
import { getFirestore, type Firestore, FieldValue, FieldPath } from 'firebase-admin/firestore'
import { aboutRecipe, buildRecipeIndexEntry, recipeContentFingerprint, type RecipeDoc } from '@emilio/culinary'
import { isStale } from './reaper'
import type { WorkerConfig } from './config'
import { mergeGroceryIngredients } from '../../../apps/recipes/src/lib/grocery-signature'
import type { Recipe, ShoppableIngredient, WorkerStore } from './types'

/**
 * Initialises firebase-admin from the service-account JSON and returns the Firestore handle
 * (used both by the store below and by the onSnapshot listeners in index.ts). The env JSON is the
 * raw Google-downloaded service account (snake_case), so map its fields to what `cert()` wants.
 */
export function initFirestore(config: WorkerConfig): Firestore {
  if (getApps().length === 0) {
    const sa = config.serviceAccount as {
      project_id?: string
      client_email?: string
      private_key?: string
    }
    initializeApp({
      credential: cert({
        projectId: sa.project_id,
        clientEmail: sa.client_email,
        privateKey: sa.private_key,
      }),
    })
  }
  const db = getFirestore()
  // Job results can carry explicitly-undefined fields; let the SDK drop them rather than reject
  // the write (the Cloudflare REST client serialised these as nullValue — same net effect).
  db.settings({ ignoreUndefinedProperties: true })
  return db
}

const nowIso = () => new Date().toISOString()

/** firebase-admin-backed WorkerStore. All claims are transactional (see the interface doc). */
export function createFirestoreStore(db: Firestore): WorkerStore {
  const groceryLists = db.collection('grocery_lists')
  const importJobs = db.collection('import_jobs')
  const importBatches = db.collection('import_batches')
  const recipes = db.collection('recipes')

  /**
   * Finishes one import job and moves its batch's counters in the same transaction, so the badge
   * can never disagree with the jobs it counts — three jobs finishing at once (the concurrency
   * cap) would otherwise race on a read-modify-write of the batch.
   *
   * A batch is `complete` only if nothing failed, `partial` if some did, `failed` if none
   * succeeded — the client needs to distinguish "all fifteen are waiting for you" from "twelve
   * are, and three need another go".
   */
  const finishImport = async (
    jobId: string,
    outcome: 'complete' | 'error',
    fields: Record<string, unknown>,
  ) => {
    const jobRef = importJobs.doc(jobId)

    await db.runTransaction(async (tx) => {
      const jobSnap = await tx.get(jobRef)
      if (!jobSnap.exists) return
      const job = jobSnap.data() as {
        status?: string
        batchId?: string
        reviewState?: string
      }
      // Only a job this worker still holds may be finished — the reaper may have given up on it
      // already, and double-counting it would leave the batch permanently short of its total.
      if (job.status !== 'processing') return

      const batchRef = job.batchId ? importBatches.doc(job.batchId) : null
      const batchSnap = batchRef ? await tx.get(batchRef) : null

      tx.update(jobRef, {
        ...fields,
        status: outcome,
        updatedAt: nowIso(),
        // Set only if the enqueue didn't: this is what the badge counts, and a completed job with
        // no reviewState would be invisible in the review flow.
        ...(job.reviewState ? {} : { reviewState: 'unreviewed' }),
        importClaimedAt: FieldValue.delete(),
      })

      if (!batchRef || !batchSnap?.exists) return
      const batch = batchSnap.data() as {
        total?: number
        completed?: number
        failed?: number
      }
      const completed = (batch.completed ?? 0) + (outcome === 'complete' ? 1 : 0)
      const failed = (batch.failed ?? 0) + (outcome === 'error' ? 1 : 0)
      const total = batch.total ?? 0
      const done = completed + failed >= total

      tx.update(batchRef, {
        completed,
        failed,
        status: done
          ? failed === 0
            ? 'complete'
            : completed === 0
              ? 'failed'
              : 'partial'
          : 'processing',
        updatedAt: nowIso(),
      })
    })
  }

  return {
    async claimGrocery(listId) {
      const ref = groceryLists.doc(listId)
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (!snap.exists) return null
        const data = snap.data() as {
          status?: string
          inputRecipes?: Recipe[]
          inputRecipeIds?: string[]
        }
        if (data.status !== 'pending') return null
        tx.update(ref, {
          status: 'processing',
          progress: 0,
          message: 'Analyzing recipes...',
          groceryClaimedAt: nowIso(),
          updatedAt: nowIso(),
        })
        return {
          recipes: Array.isArray(data.inputRecipes) ? data.inputRecipes : [],
          sourceRecipeIds: Array.isArray(data.inputRecipeIds) ? data.inputRecipeIds : [],
        }
      })
    },

    async writeGroceryProgress(listId, progress, message) {
      await groceryLists.doc(listId).update({ progress, message, updatedAt: nowIso() })
    },

    async completeGrocery(listId, ingredients, sourceRecipeIds) {
      const ref = groceryLists.doc(listId)
      // Transactional so the merge reads the list as it is *now*, not as it was when the job was
      // claimed: generation takes a minute or two, and the cook ticking an item off or adding one
      // during that window writes to this same document. A plain overwrite discarded all of it.
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        const previous = (snap.data()?.ingredients ?? []) as ShoppableIngredient[]
        tx.update(ref, {
          ingredients: mergeGroceryIngredients(previous, ingredients),
          sourceRecipeIds,
          status: 'complete',
          progress: 100,
          message: 'Done!',
          updatedAt: nowIso(),
          // The input payload was only needed to run the job — don't leave it on the doc.
          inputRecipes: FieldValue.delete(),
          inputRecipeIds: FieldValue.delete(),
          groceryClaimedAt: FieldValue.delete(),
        })
      })
    },

    async failGrocery(listId, message) {
      await groceryLists.doc(listId).update({
        status: 'error',
        message,
        updatedAt: nowIso(),
        groceryClaimedAt: FieldValue.delete(),
      })
    },

    async claimImport(jobId) {
      const ref = importJobs.doc(jobId)
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (!snap.exists) return null
        const data = snap.data() as {
          status?: string
          batchId?: string
          createdBy?: string
          photoKeys?: string[]
        }
        if (data.status !== 'pending') return null

        const photoKeys = Array.isArray(data.photoKeys) ? data.photoKeys.filter(Boolean) : []
        if (photoKeys.length === 0) {
          // Nothing to parse — fail it here rather than claiming it and looping through the
          // pipeline to reach the same conclusion.
          tx.update(ref, {
            status: 'error',
            error: 'This import job has no photos attached.',
            updatedAt: nowIso(),
          })
          return null
        }

        tx.update(ref, {
          status: 'processing',
          importClaimedAt: nowIso(),
          updatedAt: nowIso(),
        })
        return {
          batchId: data.batchId ?? '',
          createdBy: data.createdBy ?? '',
          photoKeys,
        }
      })
    },

    async completeImport(jobId, result) {
      await finishImport(jobId, 'complete', {
        parsedRecipe: result.parsedRecipe,
        ...(result.partialFailure ? { partialFailure: result.partialFailure } : {}),
        error: FieldValue.delete(),
      })
    },

    async failImport(jobId, message) {
      await finishImport(jobId, 'error', {
        error: message,
        parsedRecipe: null,
      })
    },

    async reapStuckGrocery(deadlineMs, now) {
      const snap = await groceryLists.where('status', '==', 'processing').get()
      let count = 0
      for (const doc of snap.docs) {
        const claimedAt = (doc.data() as { groceryClaimedAt?: string }).groceryClaimedAt
        if (!isStale(claimedAt, now, deadlineMs)) continue
        await doc.ref.update({
          status: 'error',
          message: 'Generation did not finish in time and was cancelled.',
          updatedAt: nowIso(),
          groceryClaimedAt: FieldValue.delete(),
        })
        count++
      }
      return count
    },

    async reapStuckImports(deadlineMs, now) {
      const snap = await importJobs.where('status', '==', 'processing').get()
      let count = 0
      for (const doc of snap.docs) {
        const claimedAt = (doc.data() as { importClaimedAt?: string }).importClaimedAt
        if (!isStale(claimedAt, now, deadlineMs)) continue
        // Goes through the same finisher as a normal failure so the batch counters move too —
        // otherwise an abandoned job leaves its batch stuck at `processing` forever and the
        // badge never settles.
        await finishImport(doc.id, 'error', {
          error: 'This import did not finish in time. Try it again.',
          parsedRecipe: null,
        })
        count++
      }
      return count
    },

    async claimRecipeNormalization(recipeId) {
      const ref = recipes.doc(recipeId)
      return db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (!snap.exists) return null
        const data = snap.data() as Partial<RecipeDoc>
        if (data.normalizationStatus !== 'pending') return null

        tx.update(ref, {
          normalizationStatus: 'processing',
          normalizationClaimedAt: nowIso(),
          normalizationError: FieldValue.delete(),
        })

        return {
          id: recipeId,
          ...(data.familyId !== undefined ? { familyId: data.familyId } : {}),
          ...(data.createdBy !== undefined ? { createdBy: data.createdBy } : {}),
          ...(data.title !== undefined ? { title: data.title } : {}),
          ...(data.sourceText !== undefined ? { sourceText: data.sourceText } : {}),
          ...(Array.isArray(data.ingredients) ? { ingredients: data.ingredients } : {}),
          ...(Array.isArray(data.ingredientGroups)
            ? { ingredientGroups: data.ingredientGroups }
            : {}),
          ...(Array.isArray(data.steps) ? { steps: data.steps } : {}),
          ...(Array.isArray(data.stepGroups) ? { stepGroups: data.stepGroups } : {}),
          ...(data.cookingLayout ? { cookingLayout: data.cookingLayout } : {}),
          ...(data.servings !== undefined ? { servings: data.servings } : {}),
          ...(data.prepTime !== undefined ? { prepTime: data.prepTime } : {}),
          ...(data.cookTime !== undefined ? { cookTime: data.cookTime } : {}),
          ...(Array.isArray(data.equipment) ? { equipment: data.equipment } : {}),
          ...(Array.isArray(data.tags) ? { tags: data.tags } : {}),
          ...(data.thumbUrl !== undefined ? { thumbUrl: data.thumbUrl } : {}),
          ...(Array.isArray(data.images) ? { images: data.images } : {}),
          ...(data.finishedImage !== undefined ? { finishedImage: data.finishedImage } : {}),
          ...(data.sourceImage !== undefined ? { sourceImage: data.sourceImage } : {}),
          ...(data.createdAt !== undefined ? { createdAt: data.createdAt } : {}),
          ...(data.updatedAt !== undefined ? { updatedAt: data.updatedAt } : {}),
        }
      })
    },

    async completeRecipeNormalization(recipeId, result) {
      const recipeRef = recipes.doc(recipeId)

      await db.runTransaction(async (tx) => {
        const recipeSnap = await tx.get(recipeRef)
        if (!recipeSnap.exists) return
        const data = recipeSnap.data() as Partial<RecipeDoc>
        // Only a job this worker still holds may be completed — if the reaper already flipped it
        // to error (or another worker re-claimed it), do not overwrite with stale output.
        if (data.normalizationStatus !== 'processing') return

        const familyId = result.familyId || data.familyId
        const indexRef = familyId
          ? db.collection('families').doc(familyId).collection('meta').doc('recipeIndex')
          : null
        const indexSnap = indexRef ? await tx.get(indexRef) : null

        const normalizedAt = nowIso()

        // The recipe was edited while the AI was working: the person's version wins.
        if (
          result.contentBefore !== undefined &&
          recipeContentFingerprint(data) !== result.contentBefore
        ) {
          tx.update(recipeRef, {
            normalizationStatus: 'idle',
            normalizationClaimedAt: FieldValue.delete(),
            normalizationError: FieldValue.delete(),
          })
          if (indexSnap?.exists && indexRef) {
            tx.update(
              indexRef,
              new FieldPath('recipes', recipeId),
              buildRecipeIndexEntry({
                ...data,
                id: recipeId,
                title: data.title ?? '',
                normalizationStatus: 'idle',
              }),
              new FieldPath('lastSyncedAt'),
              normalizedAt,
            )
          }
          return
        }

        const hasTitle = typeof data.title === 'string' && data.title.trim().length > 0
        const suggestedTitle =
          typeof result.suggestedTitle === 'string' ? result.suggestedTitle.trim() : ''
        const hasEquipment = Array.isArray(data.equipment) && data.equipment.length > 0
        const hasPrepTime = typeof data.prepTime === 'number' && Number.isFinite(data.prepTime)
        const hasCookTime = typeof data.cookTime === 'number' && Number.isFinite(data.cookTime)

        const backfilledTitle = !hasTitle && suggestedTitle ? suggestedTitle : undefined
        const backfilledEquipment =
          !hasEquipment && result.cookingLayout.equipment.length > 0
            ? result.cookingLayout.equipment
            : undefined
        const backfilledPrepTime =
          !hasPrepTime &&
          typeof result.cookingLayout.activeMinutes === 'number' &&
          Number.isFinite(result.cookingLayout.activeMinutes) &&
          result.cookingLayout.activeMinutes >= 0
            ? result.cookingLayout.activeMinutes
            : undefined

        let backfilledCookTime: number | undefined
        if (
          !hasCookTime &&
          !aboutRecipe(result.cookingLayout).isTotalWorkedOut &&
          typeof result.cookingLayout.totalMinutes === 'number' &&
          Number.isFinite(result.cookingLayout.totalMinutes) &&
          result.cookingLayout.totalMinutes >= 0
        ) {
          const effectivePrep =
            typeof data.prepTime === 'number' && Number.isFinite(data.prepTime)
              ? data.prepTime
              : (backfilledPrepTime ?? 0)
          backfilledCookTime = Math.max(0, result.cookingLayout.totalMinutes - effectivePrep)
        }

        // Non-destructive: NEVER write sourceText, ingredients, or steps.
        tx.update(recipeRef, {
          cookingLayout: result.cookingLayout,
          normalizationStatus: 'complete',
          normalizedAt,
          normalizationClaimedAt: FieldValue.delete(),
          normalizationError: FieldValue.delete(),
          ...(backfilledTitle !== undefined ? { title: backfilledTitle } : {}),
          ...(backfilledEquipment !== undefined ? { equipment: backfilledEquipment } : {}),
          ...(backfilledPrepTime !== undefined ? { prepTime: backfilledPrepTime } : {}),
          ...(backfilledCookTime !== undefined ? { cookTime: backfilledCookTime } : {}),
        })

        // Update the family recipe index entry only if meta/recipeIndex already exists — never
        // create an incomplete index document containing just one recipe.
        if (indexSnap?.exists && indexRef) {
          const updatedRecipe: RecipeDoc = {
            ...data,
            id: recipeId,
            title: backfilledTitle ?? data.title ?? '',
            ...(backfilledEquipment !== undefined ? { equipment: backfilledEquipment } : {}),
            ...(backfilledPrepTime !== undefined ? { prepTime: backfilledPrepTime } : {}),
            ...(backfilledCookTime !== undefined ? { cookTime: backfilledCookTime } : {}),
            cookingLayout: result.cookingLayout,
            normalizationStatus: 'complete',
            normalizedAt,
          }
          const indexEntry = buildRecipeIndexEntry(updatedRecipe)
          tx.update(
            indexRef,
            new FieldPath('recipes', recipeId),
            indexEntry,
            new FieldPath('lastSyncedAt'),
            normalizedAt,
          )
        }
      })
    },

    async failRecipeNormalization(recipeId, message) {
      const ref = recipes.doc(recipeId)
      await db.runTransaction(async (tx) => {
        const snap = await tx.get(ref)
        if (!snap.exists) return
        const data = snap.data() as { normalizationStatus?: string }
        if (data.normalizationStatus !== 'processing') return
        tx.update(ref, {
          normalizationStatus: 'error',
          normalizationError: message,
          normalizationClaimedAt: FieldValue.delete(),
        })
      })
    },

    async reapStuckNormalizations(deadlineMs, now) {
      const snap = await recipes.where('normalizationStatus', '==', 'processing').get()
      let count = 0
      for (const doc of snap.docs) {
        const claimedAt = (doc.data() as { normalizationClaimedAt?: string })
          .normalizationClaimedAt
        if (!isStale(claimedAt, now, deadlineMs)) continue
        const reaped = await db.runTransaction(async (tx) => {
          const fresh = await tx.get(doc.ref)
          if (!fresh.exists) return false
          const data = fresh.data() as {
            normalizationStatus?: string
            normalizationClaimedAt?: string
          }
          if (data.normalizationStatus !== 'processing') return false
          if (!isStale(data.normalizationClaimedAt, now, deadlineMs)) return false
          tx.update(doc.ref, {
            normalizationStatus: 'error',
            normalizationError: 'Recipe normalization did not finish in time. Try again.',
            normalizationClaimedAt: FieldValue.delete(),
          })
          return true
        })
        if (reaped) count++
      }
      return count
    },
  }
}
