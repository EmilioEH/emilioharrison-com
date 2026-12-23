import {
  buildRecipeIndexEntry,
  type RecipeDoc,
  type RecipeIndexDoc,
  type RecipeIndexEntry,
} from '@emilio/culinary'
import type { FirebaseRestService } from './firebase-rest'

/**
 * Explicit allowlist of Firestore fields projected for `families/{familyId}/meta/recipeIndex`.
 * Deliberately excludes `versions`, `sourceText`, `steps`, `stepGroups`, and other heavy fields.
 * Sent via `structuredQuery.select.fields` on `:runQuery` (the REST query equivalent of
 * `mask.fieldPaths` on `documents.get`/`documents.list`).
 */
export const RECIPE_INDEX_SELECT_FIELDS = [
  'title',
  'thumbUrl',
  'images',
  'finishedImage',
  'sourceImage',
  'protein',
  'prepTime',
  'cookTime',
  'equipment',
  'tags',
  'ingredients',
  'cookingLayout',
  'normalizationStatus',
  'normalizedAt',
  'createdAt',
  'updatedAt',
] as const

export interface SyncIndexResult {
  count: number
  lastSyncedAt: string
  indexDoc: RecipeIndexDoc
}

export async function syncFamilyRecipeIndex(
  db: FirebaseRestService,
  familyId: string,
): Promise<SyncIndexResult> {
  const docs = await db.runQuery<RecipeDoc>(
    'recipes',
    { field: 'familyId', op: 'EQUAL', value: familyId },
    { select: RECIPE_INDEX_SELECT_FIELDS },
  )

  const recipes: Record<string, RecipeIndexEntry> = {}
  for (const doc of docs) {
    if (!doc?.id) continue
    recipes[doc.id] = buildRecipeIndexEntry(doc)
  }

  const lastSyncedAt = new Date().toISOString()
  const indexDoc: RecipeIndexDoc = { lastSyncedAt, recipes }

  await db.setDocument(`families/${familyId}/meta`, 'recipeIndex', indexDoc)

  return {
    count: Object.keys(recipes).length,
    lastSyncedAt,
    indexDoc,
  }
}
