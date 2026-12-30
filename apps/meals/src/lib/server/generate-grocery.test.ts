import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import {
  computeGroceryPlanSignature,
  type GroceryItem,
  type GroceryListDoc,
  type HouseholdDoc,
  type RecipeDoc,
  type WeeklyPlanDoc,
} from '@emilio/culinary'
import type { FirebaseRestService } from './firebase-rest'
import { generateGroceryForHousehold } from './generate-grocery'

const FAMILY_ID = 'family-emilio'
const WEEK_ID = '2026-12-21'

const soupRecipe: RecipeDoc = {
  id: 'soup-1',
  familyId: FAMILY_ID,
  title: 'Corn and Wild Rice Soup',
  ingredients: [
    { name: 'carrots, diced', amount: '1/2 cup', quantity: 0.5, unit: 'cup' },
    { name: 'celery, diced', amount: '1/2 cup', quantity: 0.5, unit: 'cup' },
    { name: 'fresh thyme', amount: '1 sprig', quantity: 1, unit: 'sprig' },
  ],
}

const otherHouseholdRecipe: RecipeDoc = {
  id: 'other-1',
  familyId: 'family-other',
  title: 'Secret Neighbor Dish',
  ingredients: [{ name: 'truffles', amount: '2 oz' }],
}

function makeFakeDb(docs: Record<string, unknown>) {
  const store = new Map<string, unknown>(Object.entries(docs))
  const setDocument = vi.fn(async (collection: string, id: string, data: unknown) => {
    store.set(`${collection}/${id}`, structuredClone(data))
    return data
  })
  const getDocument = vi.fn(async <T>(collection: string, id: string): Promise<T | null> => {
    const val = store.get(`${collection}/${id}`)
    return val === undefined ? null : (structuredClone(val) as T)
  })
  return {
    db: { getDocument, setDocument } as unknown as FirebaseRestService,
    store,
    getDocument,
    setDocument,
  }
}

describe('generateGroceryForHousehold', () => {
  it('returns 400 for invalid weekStartDate', async () => {
    const { db } = makeFakeDb({})
    const res = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: 'not-a-date',
      geminiApiKey: 'test-key',
    })
    expect(res.status).toBe(400)
  })

  it('short-circuits with fresh status when persisted store-unit list already matches plan signature', async () => {
    const plan: WeeklyPlanDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:00:00.000Z',
      meals: [
        {
          recipeId: 'soup-1',
          day: null,
          servingsMultiplier: 1,
          isCooked: false,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    }
    const sig = computeGroceryPlanSignature(plan.meals, { 'soup-1': soupRecipe })
    const existingList: GroceryListDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:05:00.000Z',
      itemsByKey: {
        carrot: {
          key: 'carrot',
          name: 'carrot',
          displayName: 'carrots',
          aisle: 'Produce',
          quantity: 2,
          unit: 'piece',
          family: 'count',
          amountText: '2',
          sourceRecipeIds: ['soup-1'],
          sourceBreakdown: [
            { recipeId: 'soup-1', recipeTitle: 'Corn and Wild Rice Soup', amountText: '½ cup carrots, diced' },
          ],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: false,
          isManual: false,
          isStoreOptimized: true,
          planSignature: sig,
        },
      },
    }

    const { db, setDocument } = makeFakeDb({
      [`families/${FAMILY_ID}/weeklyPlans/${WEEK_ID}`]: plan,
      [`families/${FAMILY_ID}/groceryLists/${WEEK_ID}`]: existingList,
      'recipes/soup-1': soupRecipe,
    })
    const generateCore = vi.fn()

    const res = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: 'test-key',
      createGemini: vi.fn(async () => ({}) as GoogleGenAI),
      generateCore,
    })

    expect(res.status).toBe(200)
    if (res.status === 200) {
      expect(res.body.status).toBe('fresh')
      expect(res.body.planSignature).toBe(sig)
    }
    expect(generateCore).not.toHaveBeenCalled()
    expect(setDocument).not.toHaveBeenCalled()
  })

  it('converts recipes to store units, enforces household isolation, preserves check-offs/manual staples, and writes only the 3 allowed top-level keys', async () => {
    const plan: WeeklyPlanDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:00:00.000Z',
      meals: [
        {
          recipeId: 'soup-1',
          day: null,
          servingsMultiplier: 1,
          isCooked: false,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
        {
          recipeId: 'other-1',
          day: null,
          servingsMultiplier: 1,
          isCooked: false,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    }

    const manualItem: GroceryItem = {
      key: 'manual:milk-abc',
      name: 'milk',
      displayName: 'Whole milk',
      aisle: 'Dairy & Eggs',
      amountText: '1 gallon',
      sourceRecipeIds: [],
      sourceBreakdown: [],
      isPantryStaple: false,
      pantrySweepReviewed: false,
      isPantrySkipped: false,
      isChecked: true,
      isManual: true,
    }
    const existingList: GroceryListDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:01:00.000Z',
      itemsByKey: {
        [manualItem.key]: manualItem,
        carrot: {
          key: 'carrot',
          name: 'carrot',
          displayName: 'carrots, diced',
          aisle: 'Produce',
          quantity: 8,
          unit: 'tbsp',
          family: 'volume',
          amountText: '8 tbsp',
          sourceRecipeIds: ['soup-1'],
          sourceBreakdown: [
            { recipeId: 'soup-1', recipeTitle: 'Corn and Wild Rice Soup', amountText: '8 tbsp' },
          ],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: true,
          isManual: false,
        },
      },
    }
    const household: HouseholdDoc = {
      id: FAMILY_ID,
      name: 'Emilio Kitchen',
      members: ['uid-1'],
      createdBy: 'uid-1',
      createdAt: '2026-01-01T00:00:00.000Z',
      dietaryExclusions: [],
      aisleOrder: ['Produce', 'Pantry', 'Other'],
      pantryStaples: ['salt', 'olive oil'],
    }

    const { db, setDocument } = makeFakeDb({
      [`families/${FAMILY_ID}/weeklyPlans/${WEEK_ID}`]: plan,
      [`families/${FAMILY_ID}/groceryLists/${WEEK_ID}`]: existingList,
      [`families/${FAMILY_ID}`]: household,
      'recipes/soup-1': soupRecipe,
      'recipes/other-1': otherHouseholdRecipe,
    })

    const generateCore = vi.fn(
      async (
        _gemini: GoogleGenAI,
        meals: ReadonlyArray<{ recipe: RecipeDoc; servingsMultiplier: number; isCooked: boolean }>,
        opts: { householdStaples: readonly string[]; planSignature: string; timeoutMs: number },
      ) => {
        // Other household's recipe must NEVER be passed to Gemini
        expect(meals.map((m) => m.recipe.id)).toEqual(['soup-1'])
        expect(opts.householdStaples).toEqual(['salt', 'olive oil'])
      return [
        {
          key: 'carrot',
          name: 'carrot',
          displayName: 'carrots',
          aisle: 'Produce',
          quantity: 2,
          unit: 'piece',
          family: 'count' as const,
          amountText: '2',
          sourceRecipeIds: ['soup-1'],
          sourceBreakdown: [
            { recipeId: 'soup-1', recipeTitle: 'Corn and Wild Rice Soup', amountText: '½ cup carrots, diced' },
          ],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: false,
          isManual: false,
          isStoreOptimized: true,
          planSignature: opts.planSignature,
        },
        {
          key: 'celery',
          name: 'celery',
          displayName: 'celery',
          aisle: 'Produce',
          quantity: 1,
          unit: 'bunch',
          family: 'count' as const,
          amountText: '1 bunch',
          sourceRecipeIds: ['soup-1'],
          sourceBreakdown: [
            { recipeId: 'soup-1', recipeTitle: 'Corn and Wild Rice Soup', amountText: '½ cup celery, diced' },
          ],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: false,
          isManual: false,
          isStoreOptimized: true,
          planSignature: opts.planSignature,
        },
      ]
    })

    const res = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: 'test-key',
      createGemini: vi.fn(async () => ({}) as GoogleGenAI),
      generateCore,
      now: () => new Date('2026-12-21T12:00:00.000Z'),
    })

    expect(res.status).toBe(200)
    if (res.status === 200) {
      expect(res.body.status).toBe('complete')
      expect(res.body.itemCount).toBe(3)
    }

    expect(setDocument).toHaveBeenCalledTimes(1)
    const [collection, docId, payload] = setDocument.mock.calls[0]
    expect(collection).toBe(`families/${FAMILY_ID}/groceryLists`)
    expect(docId).toBe(WEEK_ID)
    // Strict Firestore rules compliance: ONLY weekStartDate, updatedAt, itemsByKey!
    expect(Object.keys(payload as Record<string, unknown>).sort()).toEqual([
      'itemsByKey',
      'updatedAt',
      'weekStartDate',
    ])
    const saved = payload as GroceryListDoc
    expect(saved.itemsByKey['manual:milk-abc']).toEqual(manualItem)
    expect(saved.itemsByKey.carrot.isChecked).toBe(true)
    expect(saved.itemsByKey.carrot.amountText).toBe('2')
    expect(saved.itemsByKey.carrot.isStoreOptimized).toBe(true)
    expect(saved.itemsByKey.celery.amountText).toBe('1 bunch')
  })

  it('clears derived items while keeping manual items when all meals are cooked or removed', async () => {
    const plan: WeeklyPlanDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:00:00.000Z',
      meals: [
        {
          recipeId: 'soup-1',
          day: null,
          servingsMultiplier: 1,
          isCooked: true,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    }
    const existingList: GroceryListDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:01:00.000Z',
      itemsByKey: {
        'manual:coffee-1': {
          key: 'manual:coffee-1',
          name: 'coffee',
          displayName: 'Coffee beans',
          aisle: 'Pantry',
          amountText: '1 bag',
          sourceRecipeIds: [],
          sourceBreakdown: [],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: false,
          isManual: true,
        },
        carrot: {
          key: 'carrot',
          name: 'carrot',
          displayName: 'carrots',
          aisle: 'Produce',
          amountText: '2',
          sourceRecipeIds: ['soup-1'],
          sourceBreakdown: [],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: false,
          isManual: false,
        },
      },
    }

    const { db, setDocument } = makeFakeDb({
      [`families/${FAMILY_ID}/weeklyPlans/${WEEK_ID}`]: plan,
      [`families/${FAMILY_ID}/groceryLists/${WEEK_ID}`]: existingList,
    })

    const res = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: '',
    })

    expect(res.status).toBe(200)
    expect(setDocument).toHaveBeenCalledTimes(1)
    const saved = setDocument.mock.calls[0][2] as GroceryListDoc
    expect(Object.keys(saved.itemsByKey)).toEqual(['manual:coffee-1'])
  })

  it('returns 504 on timeout and 503 when GEMINI_API_KEY is missing', async () => {
    const plan: WeeklyPlanDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:00:00.000Z',
      meals: [
        {
          recipeId: 'soup-1',
          day: null,
          servingsMultiplier: 1,
          isCooked: false,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    }

    const { db } = makeFakeDb({
      [`families/${FAMILY_ID}/weeklyPlans/${WEEK_ID}`]: plan,
      'recipes/soup-1': soupRecipe,
    })

    const missingKeyRes = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: '',
    })
    expect(missingKeyRes.status).toBe(503)

    const timeoutRes = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: 'test-key',
      createGemini: vi.fn(async () => ({}) as GoogleGenAI),
      generateCore: vi.fn(async () => {
        throw new Error('AI grocery request timed out after 25000ms')
      }),
    })
    expect(timeoutRes.status).toBe(504)
  })

  it('rebuilds the list and clears a nameless row left by a late check mark', async () => {
    const plan: WeeklyPlanDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:00:00.000Z',
      meals: [
        {
          recipeId: 'soup-1',
          day: null,
          servingsMultiplier: 1,
          isCooked: false,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    }
    const { db, store } = makeFakeDb({
      [`families/${FAMILY_ID}/weeklyPlans/${WEEK_ID}`]: plan,
      [`families/${FAMILY_ID}/groceryLists/${WEEK_ID}`]: {
        weekStartDate: WEEK_ID,
        updatedAt: '2026-12-21T10:05:00.000Z',
        itemsByKey: {
          'yellow onion': { isChecked: true, updatedAt: '2026-12-21T10:06:00.000Z' },
          'manual:gone': { isChecked: true, updatedAt: '2026-12-21T10:06:00.000Z' },
          'manual:milk': { key: 'manual:milk', displayName: 'Milk', isManual: true },
        },
      },
      'recipes/soup-1': soupRecipe,
    })

    const res = await generateGroceryForHousehold({
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: 'test-key',
      createGemini: async () => ({}) as GoogleGenAI,
      generateCore: async () => [
        {
          key: 'yellow onion',
          name: 'yellow onion',
          displayName: 'yellow onion',
          aisle: 'Produce',
          amountText: '1',
          sourceRecipeIds: ['soup-1'],
          sourceBreakdown: [],
          isPantryStaple: false,
          pantrySweepReviewed: false,
          isPantrySkipped: false,
          isChecked: false,
          isManual: false,
        },
      ],
    })

    expect(res.status).toBe(200)
    const saved = store.get(`families/${FAMILY_ID}/groceryLists/${WEEK_ID}`) as GroceryListDoc
    expect(Object.values(saved.itemsByKey).map((i) => i.displayName).sort()).toEqual([
      'Milk',
      'yellow onion',
    ])
  })

  it('puts food back on the list when the AI leaves it off', async () => {
    const plan: WeeklyPlanDoc = {
      weekStartDate: WEEK_ID,
      updatedAt: '2026-12-21T10:00:00.000Z',
      meals: [
        {
          recipeId: 'soup-1',
          day: null,
          servingsMultiplier: 2,
          isCooked: false,
          addedAt: '2026-12-21T10:00:00.000Z',
        },
      ],
    }
    const { db, store } = makeFakeDb({
      [`families/${FAMILY_ID}/weeklyPlans/${WEEK_ID}`]: plan,
      'recipes/soup-1': soupRecipe,
    })
    const onlyCarrots = {
      ingredients: [
        {
          name: 'carrots',
          purchaseAmount: 2,
          purchaseUnit: 'whole',
          aisle: 'Produce',
          sources: [
            { recipeId: 'soup-1', recipeTitle: soupRecipe.title, originalAmount: '1 cup carrots, diced' },
          ],
        },
      ],
    }

    const request = {
      db,
      familyId: FAMILY_ID,
      weekStartDate: WEEK_ID,
      geminiApiKey: 'test-key',
      createGemini: async () =>
        ({
          models: { generateContent: async () => ({ text: JSON.stringify(onlyCarrots) }) },
        }) as unknown as GoogleGenAI,
    }
    expect((await generateGroceryForHousehold(request)).status).toBe(200)

    const saved = store.get(`families/${FAMILY_ID}/groceryLists/${WEEK_ID}`) as GroceryListDoc
    expect(
      Object.values(saved.itemsByKey).map((i) => `${i.amountText} ${i.displayName}`).sort(),
    ).toEqual(['1 cup celery', '2 carrots', '2 sprigs fresh thyme'])
    // The completed list counts as up to date, so opening Shop again doesn't rebuild it.
    expect((await generateGroceryForHousehold(request)).body).toMatchObject({ status: 'fresh' })
  })
})
