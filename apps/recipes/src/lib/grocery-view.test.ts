import { describe, it, expect } from 'vitest'
import { buildRawShoppableIngredients } from './grocery-utils'
import { ingredientFromLine } from './ingredient-parse'
import { groceryItemKey } from './grocery-logic'
import {
  buildGroceryView,
  groceryLineText,
  groceryListText,
  shoppableAmountLabel,
} from './grocery-view'
import type { Recipe, ShoppableIngredient } from './types'

function recipe(id: string, lines: string[]): Recipe {
  return {
    id,
    title: `Recipe ${id}`,
    servings: 4,
    prepTime: 0,
    cookTime: 0,
    ingredients: lines.map(ingredientFromLine),
    steps: [],
  }
}

function lines(view: ReturnType<typeof buildGroceryView>): string[] {
  return view.flatMap((c) => c.items.map(groceryLineText))
}

describe('Raw list combining (the celery problem)', () => {
  const view = buildGroceryView(
    buildRawShoppableIngredients([
      recipe('a', ['1 celery stalk', '2 garlic cloves', '1 tbsp olive oil', '1 large onion']),
      recipe('b', ['3 celery stalks', '3 cloves garlic', '2 tbsp olive oil', '1 onion']),
    ]),
  )
  const out = lines(view)

  it('puts singular and plural spellings on one row', () => {
    expect(out.filter((l) => l.includes('celery'))).toEqual(['4 celery stalks'])
  })

  it('meets "garlic cloves" and "cloves garlic"', () => {
    expect(out.filter((l) => l.includes('garlic'))).toHaveLength(1)
    expect(out.find((l) => l.includes('garlic'))).toMatch(/^5 /)
  })

  it('adds measures across recipes', () => {
    expect(out.filter((l) => l.includes('olive oil'))).toEqual(['3 tbsp olive oil'])
  })

  it('treats a size word as the same item', () => {
    expect(out.filter((l) => l.includes('onion'))).toHaveLength(1)
  })

  it('never adds two free-text amounts together (that would drop one)', () => {
    const items: ShoppableIngredient[] = [
      { name: 'flour', purchaseAmount: 0, purchaseUnit: '2 cups', category: 'Pantry' },
      { name: 'flour', purchaseAmount: 0, purchaseUnit: '2 cups', category: 'Pantry' },
    ]
    expect(buildGroceryView(items)[0].items).toHaveLength(2)
  })

  it('keeps salt "to taste" as a single row', () => {
    const items = buildRawShoppableIngredients([
      recipe('a', ['salt to taste']),
      recipe('b', ['salt to taste']),
    ])
    expect(buildGroceryView(items).flatMap((c) => c.items)).toHaveLength(1)
  })
})

describe('shoppable amounts', () => {
  it('rounds counts up to what you can buy', () => {
    expect(shoppableAmountLabel(1.5, 'cans')).toBe('2')
    expect(shoppableAmountLabel(0.5, 'unit')).toBe('1')
    expect(shoppableAmountLabel(2.0000001, 'unit')).toBe('2')
  })

  it('writes measures as kitchen fractions', () => {
    expect(shoppableAmountLabel(1 / 3, 'cup')).toBe('⅓')
    expect(shoppableAmountLabel(1.5, 'lb')).toBe('1½')
  })

  it('prints nothing when there is no number', () => {
    expect(shoppableAmountLabel(0, 'to taste')).toBe('')
  })

  it('puts "to taste" after the name in copied text', () => {
    expect(
      groceryLineText({
        name: 'fresh dill',
        purchaseAmount: 0,
        purchaseUnit: 'to taste',
        category: 'Produce',
      }),
    ).toBe('fresh dill, to taste')
  })
})

describe('groceryListText (what Copy puts on the clipboard)', () => {
  const items: ShoppableIngredient[] = [
    { name: 'lemon', purchaseAmount: 0.5, purchaseUnit: 'unit', category: 'Produce' },
    { name: 'chickpeas', purchaseAmount: 1.5, purchaseUnit: 'cans', category: 'Pantry' },
    { name: 'eggs', purchaseAmount: 6, purchaseUnit: 'unit', category: 'Dairy' },
    {
      name: 'basil',
      purchaseAmount: 1,
      purchaseUnit: 'bunch',
      category: 'Produce',
      archivedAt: '2026-12-01',
    },
  ]

  it('groups by aisle, uses shoppable amounts and leaves out hidden rows', () => {
    expect(groceryListText(buildGroceryView(items))).toBe(
      ['Produce\n- 1 lemon', 'Dairy\n- 6 eggs', 'Pantry\n- 2 cans chickpeas'].join('\n\n'),
    )
  })

  it('leaves out what has been ticked off, and drops a header that empties', () => {
    const view = buildGroceryView(items)
    const lemon = view[0].items[0]
    expect(groceryListText(view, new Set([groceryItemKey(lemon)]))).not.toContain('Produce')
  })
})
