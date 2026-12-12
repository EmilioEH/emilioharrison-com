import { describe, expect, it } from 'vitest'
import { tidyGeneratedGroceryItems } from './grocery-tidy'

const corn = { recipeId: 'corn', recipeTitle: 'Corn and Wild Rice Soup' }
const tortilla = { recipeId: 'tort', recipeTitle: 'Chicken Tortilla Soup' }
const turkey = { recipeId: 'turk', recipeTitle: 'Turkey Meatball Soup' }

describe('tidyGeneratedGroceryItems', () => {
  // The rows below are the ones the live list showed for the week of Dec 7–13, 2026.

  it('splits a lumped herbs row into one row per herb, each with its own recipes', () => {
    const [row] = [
      {
        name: 'Fresh Herbs (Parsley, Thyme, Dill, Basil, Cilantro)',
        purchaseAmount: 4,
        purchaseUnit: 'bunches',
        category: 'Produce',
        sources: [
          { ...corn, originalAmount: '2 tbsp fresh thyme' },
          { ...corn, originalAmount: '¼ cup fresh dill' },
          { ...tortilla, originalAmount: '½ cup cilantro' },
          { ...turkey, originalAmount: '¼ cup fresh parsley' },
          { ...turkey, originalAmount: '2 tbsp fresh basil' },
        ],
      },
    ]
    const out = tidyGeneratedGroceryItems([row])
    expect(out.map((r) => r.name)).toEqual([
      'fresh parsley',
      'fresh thyme',
      'fresh dill',
      'fresh basil',
      'fresh cilantro',
    ])
    for (const r of out) {
      expect(r.purchaseAmount).toBe(1)
      expect(r.sources).toHaveLength(1)
    }
    expect(out[4].sources[0].recipeTitle).toBe('Chicken Tortilla Soup')
  })

  it('keeps a choice in brackets as one row', () => {
    const out = tidyGeneratedGroceryItems([
      {
        name: 'Cheese (cheddar or Monterey Jack)',
        purchaseAmount: 8,
        purchaseUnit: 'oz',
        category: 'Dairy',
        sources: [],
      },
    ])
    expect(out).toHaveLength(1)
  })

  it('does not turn "½ cup celery" + "3 celery" into 4 bunches', () => {
    const [row] = tidyGeneratedGroceryItems([
      {
        name: 'Celery',
        purchaseAmount: 4,
        purchaseUnit: 'bunches',
        category: 'Produce',
        sources: [
          { ...corn, originalAmount: '0.5 cup celery' },
          { ...turkey, originalAmount: '3 Celery' },
        ],
      },
    ])
    expect(row.purchaseAmount).toBe(1)
    expect(row.sources[0].originalAmount).toBe('½ cup celery')
  })

  it('keeps bunches a recipe asked for by the bunch', () => {
    const [row] = tidyGeneratedGroceryItems([
      {
        name: 'cilantro',
        purchaseAmount: 2,
        purchaseUnit: 'bunches',
        category: 'Produce',
        sources: [
          { ...tortilla, originalAmount: '1 bunch cilantro' },
          { ...corn, originalAmount: '1 bunch cilantro' },
        ],
      },
    ])
    expect(row.purchaseAmount).toBe(2)
  })

  it('replaces a generic name with the recipe’s own specific one', () => {
    const [meat, cheese] = tidyGeneratedGroceryItems([
      {
        name: 'Lean Ground Meat',
        purchaseAmount: 1,
        purchaseUnit: 'lb',
        category: 'Meat',
        sources: [{ ...turkey, originalAmount: '1 lb lean ground turkey' }],
      },
      {
        name: 'Cheese',
        purchaseAmount: 1,
        purchaseUnit: 'package',
        category: 'Dairy',
        sources: [{ ...tortilla, originalAmount: '1 cup shredded Monterey Jack cheese' }],
      },
    ])
    expect(meat.name).toBe('lean ground turkey')
    expect(cheese.name).toBe('monterey jack cheese')
  })

  it('keeps a generic name when the recipes disagree or say it themselves', () => {
    const [mixed, own] = tidyGeneratedGroceryItems([
      {
        name: 'cheese',
        purchaseAmount: 2,
        purchaseUnit: 'cups',
        category: 'Dairy',
        sources: [
          { ...tortilla, originalAmount: '1 cup cheddar cheese' },
          { ...corn, originalAmount: '1 cup parmesan cheese' },
        ],
      },
      {
        name: 'Lean Ground Meat',
        purchaseAmount: 1,
        purchaseUnit: 'lb',
        category: 'Meat',
        sources: [{ ...turkey, originalAmount: '1 lb lean ground meat' }],
      },
    ])
    expect(mixed.name).toBe('cheese')
    expect(own.name).toBe('Lean Ground Meat')
  })

  it('makes counts whole and names agree with them', () => {
    const [lemons, breasts, cream] = tidyGeneratedGroceryItems([
      {
        name: 'Lemons',
        purchaseAmount: 0.5,
        purchaseUnit: 'whole',
        category: 'Produce',
        sources: [],
      },
      {
        name: 'Chicken Breast',
        purchaseAmount: 2,
        purchaseUnit: 'whole',
        category: 'Meat',
        sources: [],
      },
      {
        name: 'Half-And-Half',
        purchaseAmount: 0.7500001,
        purchaseUnit: 'cup',
        category: 'Dairy',
        sources: [],
      },
    ])
    expect([lemons.name, lemons.purchaseAmount]).toEqual(['Lemon', 1])
    expect([breasts.name, breasts.purchaseAmount]).toEqual(['Chicken Breasts', 2])
    expect(cream.purchaseAmount).toBe(0.75)
  })

  it('drops malformed rows instead of saving them', () => {
    expect(tidyGeneratedGroceryItems([null, 'x', { name: '' }, { name: 'eggs' }])).toEqual([
      { name: 'eggs', purchaseAmount: 0, purchaseUnit: '', category: 'Other', sources: [] },
    ])
  })
})
