import type { GoogleGenAI } from '@google/genai'
import type { CookingLayout, RecipeDoc, RecipeIndexDoc } from '@emilio/culinary'
import { describe, expect, it } from 'vitest'
import type { MealsBackend } from '$lib/firebase/client'
import { createMockBackend } from '$lib/firebase/test-fixtures'
import { recipeDocToEditInput, saveRecipeEdits, type RecipeEditInput } from '$lib/recipes/recipe-mutations'
import { toRenderableRecipe } from '$lib/recipes/recipe-view-model'
import { FirestoreVersionConflictError, type FirebaseRestService } from './firebase-rest'
import { normalizeRecipeForHousehold } from './normalize-recipe'

const FAMILY = 'fam-1'

function aiLayout(ingredient: string): CookingLayout {
  return {
    equipment: ['AI bowl'],
    tags: ['AI tag'],
    allergens: [],
    ingredientGroups: [{ label: 'AI group', items: [{ name: ingredient, amount: '1 cup' }] }],
    stepPhases: [
      { title: 'AI phase', steps: [{ leadIn: 'Mix', segments: [{ type: 'text', value: 'Mix it.' }] }] },
    ],
  }
}

/** One shared recipe that both the server and a person's phone save to, like the live database. */
function kitchen(recipe: Partial<RecipeDoc>) {
  let version = 1
  let doc = { id: 'r1', familyId: FAMILY, title: 'Cookies', ...recipe } as RecipeDoc
  let indexEntry: RecipeIndexDoc['recipes'][string] | undefined

  const db: FirebaseRestService = {
    async getDocument() {
      return structuredClone(doc)
    },
    async getDocumentWithVersion() {
      return { data: structuredClone(doc), updateTime: String(version) }
    },
    async updateDocument(
      _collection: string,
      id: string,
      patch: Record<string, unknown>,
    ) {
      if (id === 'recipeIndex') {
        indexEntry = (patch as unknown as RecipeIndexDoc).recipes.r1
        return {}
      }
      const next: Record<string, unknown> = { ...doc, ...structuredClone(patch) }
      for (const key of Object.keys(next)) if (next[key] === null) delete next[key]
      doc = next as unknown as RecipeDoc
      version += 1
      return {}
    },
    async updateDocumentIfUnchanged(
      collection: string,
      id: string,
      patch: Record<string, unknown>,
      updateTime: string,
    ) {
      if (updateTime !== String(version)) throw new FirestoreVersionConflictError()
      await db.updateDocument(collection, id, patch)
    },
  } as unknown as FirebaseRestService

  const backend: MealsBackend = {
    ...createMockBackend(),
    async saveRecipeDoc(_id, patch) {
      await db.updateDocument('recipes', 'r1', patch as Record<string, unknown>)
      return structuredClone(doc)
    },
    async upsertIndexEntry(_familyId, entry) {
      indexEntry = entry
    },
  }

  return {
    current: () => doc,
    shownIngredients: () => toRenderableRecipe(doc).ingredientNames,
    indexEntry: () => indexEntry,
    edit: (change: (form: RecipeEditInput) => void) => {
      const existing = structuredClone(doc)
      const edits = recipeDocToEditInput(existing)
      change(edits)
      return saveRecipeEdits({ existing, edits, familyId: FAMILY, backend })
    },
    format: (whileAiWorks: (input: { sourceText?: string; ingredients?: unknown }) => Promise<unknown>) =>
      normalizeRecipeForHousehold({
        db,
        familyId: FAMILY,
        recipeId: 'r1',
        geminiApiKey: 'key',
        createGemini: async () => ({}) as GoogleGenAI,
        normalizeCore: async (_gemini, input) => {
          await whileAiWorks(input)
          return { cookingLayout: aiLayout('sugar') }
        },
      }),
  }
}

const imported: Partial<RecipeDoc> = {
  normalizationStatus: 'pending',
  sourceText: 'Cookies. 1 cup sugar. 2 large eggs. Mix.',
  servings: 4,
  prepTime: 10,
  cookTime: 25,
  ingredients: [
    { name: 'sugar', amount: '1 cup', original: '1 cup sugar' },
    { name: 'eggs', amount: '2 large', original: '2 large eggs' },
    { name: 'chocolate chips', amount: '1 1/2 cups', original: '1 1/2 cups chocolate chips' },
    { name: 'sweetened condensed milk', amount: '1 (14-ounce) can' },
    { name: 'flaky salt', amount: 'to taste' },
  ],
  steps: ['Mix.', 'Bake for 12 minutes: watch the edges.'],
}

describe('AI formatting never overwrites a person’s edits', () => {
  it('keeps an ingredient fixed while the AI was still working', async () => {
    const recipe = kitchen(imported)

    const result = await recipe.format(() =>
      recipe.edit((form) => {
        form.ingredientGroups[0].items[0].name = 'honey'
      }),
    )

    expect(result.status).toBe(200)
    expect(recipe.shownIngredients()).toContain('honey')
    expect(recipe.shownIngredients()).not.toContain('sugar')
    // Nothing is left saying "Formatting…" or "Retry".
    expect(recipe.current().normalizationStatus).toBe('idle')
    expect(recipe.current().normalizationClaimedAt).toBeUndefined()
    expect(recipe.indexEntry()?.ingredientNames).toContain('honey')
    expect(recipe.indexEntry()?.normalizationStatus).toBe('idle')
    if (result.status === 200) {
      expect(toRenderableRecipe(result.body.recipe).ingredientNames).toContain('honey')
    }
  })

  it('still formats the recipe when only the title was changed meanwhile, and keeps the new title', async () => {
    const recipe = kitchen(imported)

    await recipe.format(() =>
      recipe.edit((form) => {
        form.title = 'Grandma’s cookies'
      }),
    )

    expect(recipe.current().title).toBe('Grandma’s cookies')
    expect(recipe.current().normalizationStatus).toBe('complete')
    expect(recipe.current().cookingLayout?.stepPhases[0].title).toBe('AI phase')
    expect(recipe.indexEntry()?.title).toBe('Grandma’s cookies')
  })

  it('keeps the edit, without an error message, when the AI fails', async () => {
    const recipe = kitchen(imported)

    await recipe.format(async () => {
      await recipe.edit((form) => {
        form.ingredientGroups[0].items[0].name = 'honey'
      })
      throw new Error('503 overloaded')
    })

    expect(recipe.shownIngredients()).toContain('honey')
    expect(recipe.current().normalizationStatus).toBe('idle')
    expect(recipe.current().normalizationError).toBeUndefined()
    expect(recipe.indexEntry()?.ingredientNames).toContain('honey')
  })

  it('gives the AI only the edited recipe, not the old text, when formatting is retried', async () => {
    const recipe = kitchen({ ...imported, normalizationStatus: 'error' })
    await recipe.edit((form) => {
      form.ingredientGroups[0].items[0].name = 'honey'
    })
    await recipe.edit(() => {})

    let seen = ''
    await recipe.format(async (input) => {
      seen = JSON.stringify(input)
    })

    expect(seen).toContain('honey')
    expect(seen).not.toContain('sugar')
    expect(recipe.current().sourceText).toBe(imported.sourceText)
  })

  it('stops showing "Formatting" or "Retry" once a person has written their own version', async () => {
    for (const status of ['pending', 'error'] as const) {
      const recipe = kitchen({ ...imported, normalizationStatus: status })
      const saved = await recipe.edit((form) => {
        form.ingredientGroups[0].items[0].name = 'honey'
      })
      expect(saved.normalizationStatus).toBe('idle')
    }
  })

  it('leaves a recipe queued for formatting when the edit has no full recipe yet', async () => {
    const recipe = kitchen({ normalizationStatus: 'pending', sourceText: 'Pasted text', ingredients: [], steps: [] })
    const saved = await recipe.edit((form) => {
      form.title = 'Stew'
    })
    expect(saved.normalizationStatus).toBe('pending')
  })
})
