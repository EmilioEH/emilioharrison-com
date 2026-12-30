import type { RecipeDoc } from '@emilio/culinary'
import {
  memberVerdicts,
  readReviews,
  withVerdict,
  type MemberVerdict,
  type Verdict,
} from '$lib/recipes/family-verdict'
import { FirestoreVersionConflictError, type FirebaseRestService } from './firebase-rest'

const SAFE_RECIPE_ID_RE = /^[A-Za-z0-9_-]{1,128}$/
const MAX_ATTEMPTS = 4

export type SaveVerdictResult =
  | { status: 200; body: { verdicts: MemberVerdict[] } }
  | { status: 400 | 403 | 404; body: { error: string } }

/**
 * Saves one person's answer to "What did you think?" where Chefboard keeps it.
 *
 * It runs on the server because phones aren't allowed to write this list themselves. Two people
 * can answer at the same moment, so it only saves over the exact version it read.
 */
export async function saveVerdict(params: {
  db: FirebaseRestService
  familyId: string
  recipeId: string
  user: { uid: string; name?: string }
  verdict: Verdict | null
  now?: () => Date
}): Promise<SaveVerdictResult> {
  const { db, familyId, recipeId, user, verdict } = params
  const now = (params.now ?? (() => new Date()))().toISOString()

  if (!SAFE_RECIPE_ID_RE.test(recipeId)) {
    return { status: 400, body: { error: 'Invalid recipe ID.' } }
  }
  const recipe = await db.getDocument<RecipeDoc>('recipes', recipeId)
  if (!recipe) return { status: 404, body: { error: 'Recipe not found.' } }
  if (recipe.familyId !== familyId) {
    return { status: 403, body: { error: 'You do not have access to this recipe.' } }
  }

  const profile = await db.getDocument<{ displayName?: string }>('users', user.uid)
  const userName = profile?.displayName?.trim() || user.name?.trim() || 'Family member'
  const collection = `families/${familyId}/recipeData`

  for (let attempt = 1; ; attempt++) {
    const found = await db.getDocumentWithVersion<{ reviews?: unknown }>(collection, recipeId)
    const reviews = withVerdict(readReviews(found?.data.reviews), {
      recipeId,
      userId: user.uid,
      userName,
      verdict,
      now,
    })

    try {
      if (found) {
        await db.updateDocumentIfUnchanged(collection, recipeId, { reviews }, found.updateTime)
      } else {
        await db.setDocument(collection, recipeId, { id: recipeId, reviews }, true)
      }
      return { status: 200, body: { verdicts: memberVerdicts(reviews) } }
    } catch (err) {
      if (err instanceof FirestoreVersionConflictError && attempt < MAX_ATTEMPTS) continue
      throw err
    }
  }
}
