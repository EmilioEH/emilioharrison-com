import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_PANTRY_STAPLES } from './pantry-staples'
import {
  computeGroceryPlanSignature,
  generateStoreGroceryList,
  isGroceryListFreshForPlan,
  storeRowsToGroceryItems,
  tidyGeneratedStoreRows,
} from './smart-grocery-core'
import type { GroceryItem, PlannedMeal, RecipeDoc } from './types'

const soupRecipe: RecipeDoc = {
  id: 'soup-1',
  title: 'Corn and Wild Rice Soup with Smoked Sausage',
  cookingLayout: {
    equipment: ['Dutch oven'],
    tags: ['soup'],
    allergens: [],
    ingredientGroups: [
      {
        label: 'Aromatics',
        items: [
          {
            name: 'carrots',
            amount: '1/2 cup',
            quantity: 0.5,
            unit: 'cup',
            prep: 'diced',
            aisle: 'Produce',
          },
          {
            name: 'celery',
            amount: '1/2 cup',
            quantity: 0.5,
            unit: 'cup',
            prep: 'diced',
            aisle: 'Produce',
          },
          {
            name: 'fresh flat-leaf parsley',
            amount: '2 tbsp',
            quantity: 2,
            unit: 'tbsp',
            aisle: 'Produce',
          },
          {
            name: 'fresh thyme',
            amount: '1 sprig',
            quantity: 1,
            unit: 'sprig',
            aisle: 'Produce',
          },
          {
            name: 'chicken broth',
            amount: '6 cups',
            quantity: 6,
            unit: 'cup',
            aisle: 'Pantry',
          },
        ],
      },
    ],
    stepPhases: [
      {
        title: 'Cook',
        steps: [{ leadIn: 'Simmer', segments: [{ type: 'text', value: 'Simmer soup.' }] }],
      },
    ],
  },
}

const meatballsRecipe: RecipeDoc = {
  id: 'meatballs-1',
  title: 'THE BEST SWEDISH MEATBALLS',
  ingredients: [
    { name: 'fresh parsley', amount: '1 tbsp', quantity: 1, unit: 'tbsp' },
    { name: 'white or yellow onion', amount: '4 tbsp', quantity: 4, unit: 'tbsp' },
    { name: 'butter', amount: '4 tbsp', quantity: 4, unit: 'tbsp' },
  ],
}

const meal = (recipeId: string, overrides: Partial<PlannedMeal> = {}): PlannedMeal => ({
  recipeId,
  day: null,
  servingsMultiplier: 1,
  isCooked: false,
  addedAt: '2026-12-21T12:00:00.000Z',
  ...overrides,
})

describe('computeGroceryPlanSignature & isGroceryListFreshForPlan', () => {
  it('returns empty for no uncooked meals and ignores cooked meals', () => {
    const recipes = { 'soup-1': soupRecipe, 'meatballs-1': meatballsRecipe }
    expect(computeGroceryPlanSignature([], recipes)).toBe('empty')
    expect(computeGroceryPlanSignature([meal('soup-1', { isCooked: true })], recipes)).toBe('empty')
  })

  it('produces identical signatures regardless of meal order and changes on scaling or ingredient edits', () => {
    const recipes = { 'soup-1': soupRecipe, 'meatballs-1': meatballsRecipe }
    const sigA = computeGroceryPlanSignature([meal('soup-1'), meal('meatballs-1')], recipes)
    const sigB = computeGroceryPlanSignature([meal('meatballs-1'), meal('soup-1')], recipes)
    expect(sigA).toBe(sigB)
    expect(sigA).toMatch(/^v1:[0-9a-f]{8}$/)

    const sigScaled = computeGroceryPlanSignature(
      [meal('soup-1', { servingsMultiplier: 2 }), meal('meatballs-1')],
      recipes,
    )
    expect(sigScaled).not.toBe(sigA)

    const editedMeatballs: RecipeDoc = {
      ...meatballsRecipe,
      ingredients: [...(meatballsRecipe.ingredients ?? []), { name: 'heavy cream', amount: '1 cup' }],
    }
    const sigEdited = computeGroceryPlanSignature([meal('soup-1'), meal('meatballs-1')], {
      'soup-1': soupRecipe,
      'meatballs-1': editedMeatballs,
    })
    expect(sigEdited).not.toBe(sigA)
  })

  it('detects stale legacy deterministic items vs fresh store-optimized items while ignoring manual rows', () => {
    const sig = 'v1:1234abcd'
    const manualItem: GroceryItem = {
      key: 'manual:milk-1',
      name: 'milk',
      displayName: 'Milk',
      aisle: 'Dairy & Eggs',
      amountText: '1 gallon',
      sourceRecipeIds: [],
      sourceBreakdown: [],
      isPantryStaple: false,
      pantrySweepReviewed: false,
      isPantrySkipped: false,
      isChecked: false,
      isManual: true,
    }
    const legacyDerived: GroceryItem = {
      ...manualItem,
      key: 'carrot',
      name: 'carrot',
      displayName: 'carrots, diced',
      aisle: 'Produce',
      amountText: '8 tbsp',
      isManual: false,
    }
    const freshDerived: GroceryItem = {
      ...legacyDerived,
      displayName: 'carrots',
      amountText: '2',
      isStoreOptimized: true,
      planSignature: sig,
    }

    expect(isGroceryListFreshForPlan({ [manualItem.key]: manualItem }, 'empty')).toBe(true)
    expect(isGroceryListFreshForPlan({ [legacyDerived.key]: legacyDerived }, 'empty')).toBe(false)
    expect(isGroceryListFreshForPlan({ [legacyDerived.key]: legacyDerived }, sig)).toBe(false)
    expect(
      isGroceryListFreshForPlan(
        { [manualItem.key]: manualItem, [freshDerived.key]: freshDerived },
        sig,
      ),
    ).toBe(true)
    expect(
      isGroceryListFreshForPlan({ [freshDerived.key]: freshDerived }, 'v1:deadbeef'),
    ).toBe(false)
  })
})

describe('tidyGeneratedStoreRows & storeRowsToGroceryItems', () => {
  it('splits lumped herb rows, caps celery bunches, strips prep words, drops water/ice, and formats store units', () => {
    const tidied = tidyGeneratedStoreRows([
      {
        name: 'Fresh Herbs (Parsley, Thyme)',
        purchaseAmount: 2,
        purchaseUnit: 'bunches',
        aisle: 'Produce',
        sources: [
          { recipeId: 'soup-1', recipeTitle: 'Soup', originalAmount: '2 tbsp fresh flat-leaf parsley' },
          { recipeId: 'soup-1', recipeTitle: 'Soup', originalAmount: '1 sprig fresh thyme' },
        ],
      },
      {
        name: 'celery, diced',
        purchaseAmount: 4,
        purchaseUnit: 'bunches',
        aisle: 'Produce',
        sources: [
          { recipeId: 'soup-1', recipeTitle: 'Soup', originalAmount: '0.5 cup celery' },
          { recipeId: 'r2', recipeTitle: 'Stew', originalAmount: '3 celery' },
        ],
      },
      {
        name: 'yellow onions',
        purchaseAmount: 1,
        purchaseUnit: 'whole',
        aisle: 'Produce',
        sources: [
          { recipeId: 'meatballs-1', recipeTitle: 'Meatballs', originalAmount: '4 tbsp white or yellow onion' },
        ],
      },
      {
        name: 'water',
        purchaseAmount: 2,
        purchaseUnit: 'cups',
        aisle: 'Pantry',
        sources: [{ recipeId: 'soup-1', recipeTitle: 'Soup', originalAmount: '2 cups water' }],
      },
      {
        name: 'chicken broth',
        purchaseAmount: 1.5,
        purchaseUnit: 'cartons',
        aisle: 'Pantry',
        sources: [{ recipeId: 'soup-1', recipeTitle: 'Soup', originalAmount: '6 cups chicken broth' }],
      },
    ])

    expect(tidied.map((r) => r.name)).not.toContain('water')

    const parsley = tidied.find((r) => r.name === 'fresh parsley')
    const thyme = tidied.find((r) => r.name === 'fresh thyme')
    expect(parsley?.purchaseAmount).toBe(1)
    expect(thyme?.purchaseAmount).toBe(1)

    const celery = tidied.find((r) => r.name === 'celery')
    expect(celery?.purchaseAmount).toBe(1)
    expect(celery?.sources[0].originalAmount).toBe('½ cup celery')

    const onion = tidied.find((r) => r.name.includes('onion'))
    expect(onion?.name).toBe('yellow onion')

    const broth = tidied.find((r) => r.name === 'chicken broth')
    expect(broth?.purchaseAmount).toBe(2)

    const groceryItems = storeRowsToGroceryItems(tidied, {
      householdStaples: DEFAULT_PANTRY_STAPLES,
      planSignature: 'v1:abcd1234',
    })

    const brothItem = groceryItems.find((i) => i.key === 'chicken broth')
    expect(brothItem?.amountText).toBe('2 cartons')
    expect(brothItem?.unit).toBe('carton')
    expect(brothItem?.quantity).toBe(2)
    expect(brothItem?.aisle).toBe('Pantry')
    expect(brothItem?.isStoreOptimized).toBe(true)
    expect(brothItem?.planSignature).toBe('v1:abcd1234')

    const onionItem = groceryItems.find((i) => i.key === 'yellow onion')
    expect(onionItem?.amountText).toBe('1')
    expect(onionItem?.displayName).toBe('yellow onion')
    expect(onionItem?.isPantryStaple).toBe(true)
  })
})

describe('generateStoreGroceryList', () => {
  it('sends scaled recipe ingredients to Gemini, retries once on empty output, and returns canonical GroceryItems', async () => {
    const generateContent = vi
      .fn()
      .mockResolvedValueOnce({ text: JSON.stringify({ ingredients: [] }) })
      .mockResolvedValueOnce({
        text: JSON.stringify({
          ingredients: [
            {
              name: 'carrots',
              purchaseAmount: 2,
              purchaseUnit: 'whole',
              aisle: 'Produce',
              sources: [
                {
                  recipeId: 'soup-1',
                  recipeTitle: 'Corn and Wild Rice Soup with Smoked Sausage',
                  originalAmount: '1 cup carrots, diced',
                },
              ],
            },
            {
              name: 'fresh parsley',
              purchaseAmount: 1,
              purchaseUnit: 'bunch',
              aisle: 'Produce',
              sources: [
                {
                  recipeId: 'soup-1',
                  recipeTitle: 'Corn and Wild Rice Soup with Smoked Sausage',
                  originalAmount: '4 tbsp fresh flat-leaf parsley',
                },
                {
                  recipeId: 'meatballs-1',
                  recipeTitle: 'THE BEST SWEDISH MEATBALLS',
                  originalAmount: '1 tbsp fresh parsley',
                },
              ],
            },
            {
              name: 'butter',
              purchaseAmount: 1,
              purchaseUnit: 'stick',
              aisle: 'Dairy & Eggs',
              sources: [
                {
                  recipeId: 'meatballs-1',
                  recipeTitle: 'THE BEST SWEDISH MEATBALLS',
                  originalAmount: '4 tbsp butter',
                },
              ],
            },
          ],
        }),
      })

    const fakeGemini = { models: { generateContent } } as unknown as GoogleGenAI

    const items = await generateStoreGroceryList(
      fakeGemini,
      [
        { recipe: soupRecipe, servingsMultiplier: 2, isCooked: false },
        { recipe: meatballsRecipe, servingsMultiplier: 1, isCooked: false },
      ],
      {
        householdStaples: DEFAULT_PANTRY_STAPLES,
        planSignature: 'v1:abc00001',
        timeoutMs: 10_000,
      },
    )

    expect(generateContent).toHaveBeenCalledTimes(2)
    // Verify prompt received scaled soup ingredients (1/2 cup * 2 = 1 cup carrots, diced)
    const callArg = generateContent.mock.calls[0][0]
    const promptUserText = callArg.contents[0].parts[1].text as string
    expect(promptUserText).toContain('1 cup carrots, diced')
    expect(promptUserText).toContain('4 tbsp fresh flat-leaf parsley')

    // Gemini's answer left four foods off. They are added back in the recipes' own amounts.
    expect(items.slice(3).map((i) => `${i.amountText} ${i.displayName}`)).toEqual([
      '1 cup celery',
      '2 sprigs fresh thyme',
      '4 tbsp white or yellow onion',
      '12 cups chicken broth',
    ])
    const carrots = items.find((i) => i.key === 'carrot')
    expect(carrots?.amountText).toBe('2')
    expect(carrots?.displayName).toBe('carrots')
    expect(carrots?.isStoreOptimized).toBe(true)

    const parsley = items.find((i) => i.key === 'parsley')
    expect(parsley?.amountText).toBe('1 bunch')
    expect(parsley?.sourceRecipeIds).toEqual(['soup-1', 'meatballs-1'])

    const butter = items.find((i) => i.key === 'butter')
    expect(butter?.amountText).toBe('1 stick')
    expect(butter?.aisle).toBe('Dairy & Eggs')
    expect(butter?.isPantryStaple).toBe(true)
  })
})
