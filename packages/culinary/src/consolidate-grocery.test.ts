import { describe, expect, it } from 'vitest'
import { consolidateGroceryList, mergeGroceryItemsByKey } from './consolidate-grocery'
import type { GroceryItem, RecipeDoc } from './types'

const makeNormalizedRecipe = (overrides: Partial<RecipeDoc> = {}): RecipeDoc => ({
  id: 'r1',
  title: 'Herb Skillet Chicken',
  servings: 4,
  cookingLayout: {
    equipment: ['Skillet'],
    tags: ['dinner'],
    allergens: [],
    ingredientGroups: [
      {
        label: 'Main',
        items: [
          { name: 'butter', amount: '2 tbsp', quantity: 2, unit: 'tbsp', aisle: 'Dairy & Eggs' },
          { name: 'chicken breast', amount: '8 oz', quantity: 8, unit: 'oz', aisle: 'Meat & Seafood' },
          { name: 'yellow onion', amount: '1', quantity: 1, unit: 'piece', aisle: 'Produce' },
        ],
      },
    ],
    stepPhases: [
      {
        title: 'Cook',
        steps: [{ leadIn: 'Sear', segments: [{ type: 'text', value: 'Sear chicken.' }] }],
      },
    ],
  },
  ...overrides,
})

describe('consolidateGroceryList', () => {
  it('skips meals marked isCooked', () => {
    const items = consolidateGroceryList(
      [
        {
          recipe: makeNormalizedRecipe(),
          servingsMultiplier: 1,
          isCooked: true,
        },
      ],
      { householdStaples: [] },
    )
    expect(items).toEqual([])
  })

  it('merges same-family volume, weight, and count items with US promotion and pluralization', () => {
    const r1 = makeNormalizedRecipe({ id: 'r1', title: 'Dinner One' })
    const r2 = makeNormalizedRecipe({
      id: 'r2',
      title: 'Dinner Two',
      cookingLayout: {
        equipment: ['Pot'],
        tags: [],
        allergens: [],
        ingredientGroups: [
          {
            label: 'Main',
            items: [
              { name: 'butter', amount: '1/4 cup', quantity: 0.25, unit: 'cup', aisle: 'Dairy & Eggs' },
              { name: 'chicken breast', amount: '1 lb', quantity: 1, unit: 'lb', aisle: 'Meat & Seafood' },
              { name: 'yellow onion', amount: '0.5', quantity: 0.5, unit: 'piece', aisle: 'Produce' },
            ],
          },
        ],
        stepPhases: [
          {
            title: 'Cook',
            steps: [{ leadIn: 'Simmer', segments: [{ type: 'text', value: 'Simmer gently.' }] }],
          },
        ],
      },
    })

    const items = consolidateGroceryList(
      [
        { recipe: r1, servingsMultiplier: 1, isCooked: false },
        { recipe: r2, servingsMultiplier: 1, isCooked: false },
      ],
      { householdStaples: ['yellow onion'] },
    )

    const butter = items.find((i) => i.name === 'butter')
    expect(butter).toBeDefined()
    expect(butter?.unit).toBe('tbsp')
    expect(butter?.quantity).toBe(6)
    expect(butter?.amountText).toBe('6 tbsp')
    expect(butter?.sourceRecipeIds).toEqual(['r1', 'r2'])
    expect(butter?.sourceBreakdown).toEqual([
      { recipeId: 'r1', recipeTitle: 'Dinner One', amountText: '2 tbsp' },
      { recipeId: 'r2', recipeTitle: 'Dinner Two', amountText: '¼ cup' },
    ])

    const chicken = items.find((i) => i.name === 'chicken breast')
    expect(chicken).toBeDefined()
    expect(chicken?.unit).toBe('lb')
    expect(chicken?.quantity).toBe(1.5)
    expect(chicken?.amountText).toBe('1½ lbs')

    const onion = items.find((i) => i.name === 'yellow onion')
    expect(onion).toBeDefined()
    expect(onion?.quantity).toBe(1.5)
    expect(onion?.amountText).toBe('1½')
    expect(onion?.displayName).toBe('yellow onions')
    expect(onion?.isPantryStaple).toBe(true)
  })

  it('bridges volume + weight via USDA density and falls back cleanly when density is absent', () => {
    const r1: RecipeDoc = {
      id: 'r1',
      title: 'Loaf',
      cookingLayout: {
        equipment: [],
        tags: [],
        allergens: [],
        ingredientGroups: [
          {
            label: 'Dough',
            items: [
              { name: 'all-purpose flour', amount: '1 cup', quantity: 1, unit: 'cup', aisle: 'Pantry' },
              { name: 'mystery powder', amount: '1 cup', quantity: 1, unit: 'cup', aisle: 'Pantry' },
            ],
          },
        ],
        stepPhases: [],
      },
    }
    const r2: RecipeDoc = {
      id: 'r2',
      title: 'Sauce',
      cookingLayout: {
        equipment: [],
        tags: [],
        allergens: [],
        ingredientGroups: [
          {
            label: 'Roux',
            items: [
              { name: 'all-purpose flour', amount: '125 g', quantity: 125, unit: 'g', aisle: 'Pantry' },
              { name: 'mystery powder', amount: '200 g', quantity: 200, unit: 'g', aisle: 'Pantry' },
            ],
          },
        ],
        stepPhases: [],
      },
    }

    const items = consolidateGroceryList(
      [
        { recipe: r1, servingsMultiplier: 1, isCooked: false },
        { recipe: r2, servingsMultiplier: 1, isCooked: false },
      ],
      { householdStaples: [] },
    )

    const flour = items.find((i) => i.name === 'all purpose flour')
    expect(flour).toBeDefined()
    expect(flour?.unit).toBe('g')
    expect(flour?.quantity).toBe(250)
    expect(flour?.amountText).toBe('250 g')

    const mystery = items.find((i) => i.name === 'mystery powder')
    expect(mystery).toBeDefined()
    expect(mystery?.amountText).toBe('1 cup + 200 g')
    expect(mystery?.sourceRecipeIds).toEqual(['r1', 'r2'])
  })

  it('scales by servingsMultiplier and supports legacy recipes lacking cookingLayout', () => {
    const legacy: RecipeDoc = {
      id: 'legacy-1',
      title: 'Legacy Soup',
      ingredients: [
        { name: 'chicken broth', amount: '2 cups', quantity: 2, unit: 'cup' },
        { name: 'carrots', amount: '3' },
      ],
      structuredIngredients: [
        { original: '2 cups chicken broth', name: 'chicken broth', amount: 2, unit: 'cup', category: 'Pantry' },
        { original: '3 carrots', name: 'carrots', amount: 3, unit: 'piece', category: 'Produce' },
      ],
    }

    const items = consolidateGroceryList(
      [{ recipe: legacy, servingsMultiplier: 2, isCooked: false }],
      { householdStaples: [] },
    )

    const broth = items.find((i) => i.name === 'chicken broth')
    expect(broth?.aisle).toBe('Pantry')
    expect(broth?.quantity).toBe(4)
    expect(broth?.amountText).toBe('4 cups')

    const carrot = items.find((i) => i.name === 'carrot')
    expect(carrot?.aisle).toBe('Produce')
    expect(carrot?.quantity).toBe(6)
    expect(carrot?.amountText).toBe('6')
  })
})

describe('mergeGroceryItemsByKey', () => {
  const baseItem = (overrides: Partial<GroceryItem>): GroceryItem => ({
    key: 'chicken breast',
    name: 'chicken breast',
    displayName: 'chicken breast',
    aisle: 'Meat & Seafood',
    quantity: 1,
    unit: 'lb',
    family: 'weight',
    amountText: '1 lb',
    sourceRecipeIds: ['r1'],
    sourceBreakdown: [{ recipeId: 'r1', recipeTitle: 'Meal 1', amountText: '1 lb' }],
    isPantryStaple: false,
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: false,
    ...overrides,
  })

  it('preserves flags and manual items, resets isChecked with addedDeltaText on increase, and removes dropped items', () => {
    const previous: Record<string, GroceryItem> = {
      'chicken breast': baseItem({ isChecked: true }),
      'olive oil': baseItem({
        key: 'olive oil',
        name: 'olive oil',
        displayName: 'olive oil',
        aisle: 'Pantry',
        quantity: 2,
        unit: 'tbsp',
        family: 'volume',
        amountText: '2 tbsp',
        isPantryStaple: true,
        pantrySweepReviewed: true,
        isPantrySkipped: true,
      }),
      carrot: baseItem({
        key: 'carrot',
        name: 'carrot',
        displayName: 'carrots',
        aisle: 'Produce',
        quantity: 2,
        unit: 'piece',
        family: 'count',
        amountText: '2',
      }),
      'manual:towels': baseItem({
        key: 'manual:towels',
        name: 'paper towels',
        displayName: 'paper towels',
        aisle: 'Household',
        quantity: 1,
        unit: 'piece',
        family: 'count',
        amountText: '1',
        sourceRecipeIds: [],
        sourceBreakdown: [],
        isManual: true,
        isChecked: true,
      }),
    }

    const derived: GroceryItem[] = [
      baseItem({
        quantity: 2,
        amountText: '2 lbs',
        sourceRecipeIds: ['r1', 'r2'],
        sourceBreakdown: [
          { recipeId: 'r1', recipeTitle: 'Meal 1', amountText: '1 lb' },
          { recipeId: 'r2', recipeTitle: 'Meal 2', amountText: '1 lb' },
        ],
      }),
      baseItem({
        key: 'olive oil',
        name: 'olive oil',
        displayName: 'olive oil',
        aisle: 'Pantry',
        quantity: 2,
        unit: 'tbsp',
        family: 'volume',
        amountText: '2 tbsp',
        isPantryStaple: true,
      }),
    ]

    const result = mergeGroceryItemsByKey(previous, derived)

    expect(result.nextItemsByKey['manual:towels']).toEqual(previous['manual:towels'])
    expect(result.nextItemsByKey['olive oil'].pantrySweepReviewed).toBe(true)
    expect(result.nextItemsByKey['olive oil'].isPantrySkipped).toBe(true)

    expect(result.nextItemsByKey['chicken breast'].isChecked).toBe(false)
    expect(result.nextItemsByKey['chicken breast'].amountText).toBe('2 lbs')
    expect(result.nextItemsByKey['chicken breast'].addedDeltaText).toBe('+1 lb')
    expect(result.changedKeys).toContain('chicken breast')
    expect(result.changedKeys).not.toContain('olive oil')

    expect(result.nextItemsByKey['carrot']).toBeUndefined()
    expect(result.removedKeys).toEqual(['carrot'])
  })

  it('unchecks checked items when a second meal causes a cross-family bridged or mixed-unit increase', () => {
    const previous: Record<string, GroceryItem> = {
      'all purpose flour': baseItem({
        key: 'all purpose flour',
        name: 'all purpose flour',
        displayName: 'all-purpose flour',
        aisle: 'Pantry',
        quantity: 1,
        unit: 'cup',
        family: 'volume',
        amountText: '1 cup',
        sourceRecipeIds: ['r1'],
        sourceBreakdown: [{ recipeId: 'r1', recipeTitle: 'Loaf', amountText: '1 cup' }],
        isChecked: true,
      }),
      'mystery powder': baseItem({
        key: 'mystery powder',
        name: 'mystery powder',
        displayName: 'mystery powder',
        aisle: 'Pantry',
        quantity: 1,
        unit: 'cup',
        family: 'volume',
        amountText: '1 cup',
        sourceRecipeIds: ['r1'],
        sourceBreakdown: [{ recipeId: 'r1', recipeTitle: 'Loaf', amountText: '1 cup' }],
        isChecked: true,
      }),
    }

    const derived: GroceryItem[] = [
      baseItem({
        key: 'all purpose flour',
        name: 'all purpose flour',
        displayName: 'all-purpose flour',
        aisle: 'Pantry',
        quantity: 250,
        unit: 'g',
        family: 'weight',
        amountText: '250 g',
        sourceRecipeIds: ['r1', 'r2'],
        sourceBreakdown: [
          { recipeId: 'r1', recipeTitle: 'Loaf', amountText: '1 cup' },
          { recipeId: 'r2', recipeTitle: 'Sauce', amountText: '125 g' },
        ],
      }),
      {
        key: 'mystery powder',
        name: 'mystery powder',
        displayName: 'mystery powder',
        aisle: 'Pantry',
        amountText: '1 cup + 200 g',
        sourceRecipeIds: ['r1', 'r2'],
        sourceBreakdown: [
          { recipeId: 'r1', recipeTitle: 'Loaf', amountText: '1 cup' },
          { recipeId: 'r2', recipeTitle: 'Sauce', amountText: '200 g' },
        ],
        isPantryStaple: false,
        pantrySweepReviewed: false,
        isPantrySkipped: false,
        isChecked: false,
        isManual: false,
      },
    ]

    const result = mergeGroceryItemsByKey(previous, derived)
    expect(result.nextItemsByKey['all purpose flour'].isChecked).toBe(false)
    expect(result.nextItemsByKey['all purpose flour'].addedDeltaText).toBe('+125 g')
    expect(result.nextItemsByKey['mystery powder'].isChecked).toBe(false)
    expect(result.nextItemsByKey['mystery powder'].addedDeltaText).toBe('+200 g')
    expect(result.changedKeys).toEqual(expect.arrayContaining(['all purpose flour', 'mystery powder']))
  })
})

it('adds cups and pounds of the same food together, by the weights the recipes show', () => {
  const buy = (name: string, amounts: string[]) =>
    consolidateGroceryList(
      amounts.map((amount, i) => ({
        recipe: { id: `r${i}`, title: `R${i}`, servings: 4, ingredients: [{ name, amount }], steps: ['Cook.'] } as RecipeDoc,
        servingsMultiplier: 1,
        isCooked: false,
      })),
      { householdStaples: [] },
    ).map((item) => item.amountText)
  expect(buy('sharp cheddar', ['1 cup', '8 oz'])).toEqual(['340 g'])
  expect(buy('peanuts', ['1 cup', '8 oz'])).toEqual(['375 g'])
  // An average onion is for the recipe page. Shopping still counts them.
  expect(buy('yellow onion', ['1', '2'])).toEqual(['3'])
  expect(buy('garlic powder', ['1 tsp', '1 tsp'])).toEqual(['2 tsp'])
})
