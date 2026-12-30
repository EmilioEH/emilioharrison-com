import type { GoogleGenAI } from '@google/genai'
import type { CookingLayout, RecipeDoc } from '@emilio/culinary'
import { describe, expect, it, vi } from 'vitest'
import type { FirebaseRestService } from './firebase-rest'
import {
  isStaleNormalizationClaim,
  normalizeRecipeForHousehold,
} from './normalize-recipe'

function makeLayout(overrides: Partial<CookingLayout> = {}): CookingLayout {
  return {
    activeMinutes: 15,
    totalMinutes: 45,
    servings: 6,
    equipment: ['Soup Pot', 'Immersion Blender'],
    tags: ['Soup', 'Comfort'],
    allergens: ['Dairy', 'Pork'],
    ingredientGroups: [
      {
        label: 'Base',
        items: [{ name: 'andouille sausage', amount: '7 oz', quantity: 7, unit: 'oz' }],
      },
    ],
    stepPhases: [
      {
        title: 'Brown & Simmer',
        steps: [{ leadIn: 'Brown sausage', segments: [{ type: 'text', value: 'Brown lightly.' }] }],
      },
    ],
    ...overrides,
  }
}

function makeFakeDb(doc: RecipeDoc | null) {
  return {
    getDocument: vi.fn(async () => doc),
    getDocumentWithVersion: vi.fn(async () => (doc ? { data: doc, updateTime: 'v1' } : null)),
    updateDocument: vi.fn(async () => ({})),
    updateDocumentIfUnchanged: vi.fn(async () => {}),
  } as unknown as FirebaseRestService & {
    getDocument: ReturnType<typeof vi.fn>
    updateDocument: ReturnType<typeof vi.fn>
    updateDocumentIfUnchanged: ReturnType<typeof vi.fn>
  }
}

describe('normalizeRecipeForHousehold', () => {
  it('detects stale processing claims accurately', () => {
    const now = Date.parse('2026-12-23T12:00:00.000Z')
    expect(isStaleNormalizationClaim(undefined, now)).toBe(true)
    expect(isStaleNormalizationClaim('not-a-date', now)).toBe(true)
    expect(isStaleNormalizationClaim('2026-12-23T11:59:00.000Z', now)).toBe(false)
    expect(isStaleNormalizationClaim('2026-12-23T11:58:00.000Z', now)).toBe(true)
  })

  it('rejects invalid recipe IDs, missing recipes, and cross-household access', async () => {
    const db = makeFakeDb(null)
    const badId = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: '../evil',
      geminiApiKey: 'key',
    })
    expect(badId.status).toBe(400)
    expect(db.getDocument).not.toHaveBeenCalled()

    const missing = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-missing',
      geminiApiKey: 'key',
    })
    expect(missing.status).toBe(404)

    const otherHouseDb = makeFakeDb({
      id: 'rec-other',
      familyId: 'fam-other',
      title: 'Secret Soup',
    })
    const forbidden = await normalizeRecipeForHousehold({
      db: otherHouseDb,
      familyId: 'fam-1',
      recipeId: 'rec-other',
      geminiApiKey: 'key',
    })
    expect(forbidden.status).toBe(403)
    expect(otherHouseDb.updateDocument).not.toHaveBeenCalled()
  })

  it('returns 200 idempotently when already normalized and force is false', async () => {
    const existing: RecipeDoc = {
      id: 'rec-done',
      familyId: 'fam-1',
      title: 'Corn Soup',
      normalizationStatus: 'complete',
      cookingLayout: makeLayout(),
    }
    const db = makeFakeDb(existing)
    const normalizeCore = vi.fn()

    const result = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-done',
      geminiApiKey: 'key',
      normalizeCore,
    })

    expect(result.status).toBe(200)
    expect(result.body).toMatchObject({ status: 'complete', alreadyNormalized: true })
    expect(normalizeCore).not.toHaveBeenCalled()
  })

  it('returns 202 when another fresh processing claim is active', async () => {
    const db = makeFakeDb({
      id: 'rec-busy',
      familyId: 'fam-1',
      title: 'Corn Soup',
      normalizationStatus: 'processing',
      normalizationClaimedAt: '2026-12-23T11:59:30.000Z',
    })
    const normalizeCore = vi.fn()

    const result = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-busy',
      geminiApiKey: 'key',
      normalizeCore,
      now: () => new Date('2026-12-23T12:00:00.000Z'),
    })

    expect(result.status).toBe(202)
    expect(result.body).toEqual({ status: 'processing' })
    expect(normalizeCore).not.toHaveBeenCalled()
  })

  it('reclaims stale processing claims, preserves sourceText/ingredients/steps, backfills missing metadata, and patches only the single recipeIndex entry', async () => {
    const existing: RecipeDoc = {
      id: 'rec-soup',
      familyId: 'fam-1',
      title: 'Corn and Wild Rice Soup with Smoked Sausage',
      sourceText: 'Verbatim original cookbook page text.',
      ingredients: [{ name: 'andouille sausage', amount: '7 oz' }],
      steps: ['Brown sausage in oil.'],
      normalizationStatus: 'processing',
      normalizationClaimedAt: '2026-12-23T11:50:00.000Z',
    }
    const db = makeFakeDb(existing)
    const normalizeCore = vi.fn(async () => ({
      cookingLayout: makeLayout({
        equipment: Array.from({ length: 60 }, (_, i) => `Tool ${i}`),
        activeMinutes: 20,
        totalMinutes: 65,
      }),
      suggestedTitle: 'Should Not Overwrite Existing Title',
    }))

    const result = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-soup',
      geminiApiKey: 'fake-gemini-key',
      createGemini: async () => ({}) as GoogleGenAI,
      normalizeCore,
      now: () => new Date('2026-12-23T12:00:00.000Z'),
    })

    expect(result.status).toBe(200)
    if (result.status !== 200) return
    expect(result.body.status).toBe('complete')
    expect(result.body.recipe.title).toBe('Corn and Wild Rice Soup with Smoked Sausage')
    expect(result.body.recipe.sourceText).toBe('Verbatim original cookbook page text.')
    expect(result.body.recipe.prepTime).toBe(20)
    expect(result.body.recipe.cookTime).toBe(45)
    expect(result.body.recipe.equipment).toHaveLength(50)
    expect('normalizationClaimedAt' in result.body.recipe).toBe(false)
    expect('normalizationError' in result.body.recipe).toBe(false)

    // Claim patch never overwrites existing sourceText
    expect(db.updateDocument).toHaveBeenNthCalledWith(
      1,
      'recipes',
      'rec-soup',
      {
        normalizationStatus: 'processing',
        normalizationClaimedAt: '2026-12-23T12:00:00.000Z',
        normalizationError: null,
      },
      { deleteNulls: true },
    )

    // Completion patch clears claim/error and never touches sourceText/ingredients/steps
    const completePatch = db.updateDocumentIfUnchanged.mock.calls[0][2] as Record<string, unknown>
    expect(completePatch.normalizationStatus).toBe('complete')
    expect(completePatch.normalizationClaimedAt).toBeNull()
    expect(completePatch.normalizationError).toBeNull()
    expect('sourceText' in completePatch).toBe(false)
    expect('ingredients' in completePatch).toBe(false)
    expect('steps' in completePatch).toBe(false)
    expect(db.updateDocumentIfUnchanged.mock.calls[0][3]).toBe('v1')

    // Nested recipeIndex patch uses backtick-quoted fieldPaths + currentDocumentExists
    expect(db.updateDocument).toHaveBeenNthCalledWith(
      2,
      'families/fam-1/meta',
      'recipeIndex',
      expect.objectContaining({
        lastSyncedAt: '2026-12-23T12:00:00.000Z',
        recipes: {
          'rec-soup': expect.objectContaining({
            id: 'rec-soup',
            hasCookingLayout: true,
            normalizationStatus: 'complete',
          }),
        },
      }),
      {
        fieldPaths: ['lastSyncedAt', 'recipes.`rec-soup`'],
        currentDocumentExists: true,
      },
    )
  })

  it('persists error and returns 503 when GEMINI_API_KEY is missing', async () => {
    const db = makeFakeDb({
      id: 'rec-no-key',
      familyId: 'fam-1',
      title: 'Corn Soup',
      ingredients: [{ name: 'corn', amount: '1 cup' }],
      steps: ['Boil corn.'],
      normalizationStatus: 'pending',
    })

    const result = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-no-key',
      geminiApiKey: '',
    })

    expect(result.status).toBe(503)
    expect(db.updateDocument).toHaveBeenCalledWith(
      'recipes',
      'rec-no-key',
      expect.objectContaining({
        normalizationStatus: 'error',
        normalizationClaimedAt: null,
      }),
      { deleteNulls: true },
    )
  })

  it('rejects title-only recipes with no written sourceText, ingredients, or steps', async () => {
    const db = makeFakeDb({
      id: 'rec-empty',
      familyId: 'fam-1',
      title: 'Empty Draft',
      normalizationStatus: 'pending',
    })
    const normalizeCore = vi.fn()

    const result = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-empty',
      geminiApiKey: 'fake-key',
      normalizeCore,
    })

    expect(result.status).toBe(400)
    expect(normalizeCore).not.toHaveBeenCalled()
    expect(db.updateDocument).toHaveBeenCalledWith(
      'recipes',
      'rec-empty',
      expect.objectContaining({
        normalizationStatus: 'error',
        normalizationClaimedAt: null,
      }),
      { deleteNulls: true },
    )
  })

  it('persists error state and returns 504 on Gemini timeout', async () => {
    const db = makeFakeDb({
      id: 'rec-timeout',
      familyId: 'fam-1',
      title: 'Corn Soup',
      sourceText: '1 cup corn. Simmer.',
      normalizationStatus: 'pending',
    })

    const result = await normalizeRecipeForHousehold({
      db,
      familyId: 'fam-1',
      recipeId: 'rec-timeout',
      geminiApiKey: 'fake-key',
      createGemini: async () => ({}) as GoogleGenAI,
      normalizeCore: vi.fn(async () => {
        throw new Error('AI request timed out after 25000ms')
      }),
      now: () => new Date('2026-12-23T12:00:00.000Z'),
    })

    expect(result.status).toBe(504)
    expect(result.body).toEqual({
      error: 'Formatting took too long. Please tap Retry to try again.',
    })
    expect(db.updateDocumentIfUnchanged).toHaveBeenCalledWith(
      'recipes',
      'rec-timeout',
      {
        normalizationStatus: 'error',
        normalizationError: 'Formatting took too long. Please tap Retry to try again.',
        normalizationClaimedAt: null,
      },
      'v1',
    )
  })
})
