import { describe, expect, it } from 'vitest'
import { deleteField, FieldPath } from 'firebase/firestore'
import {
  DEFAULT_AISLE_ORDER,
  DEFAULT_PANTRY_STAPLES,
  type GroceryItem,
  type PlannedMeal,
  type RecipeDoc,
} from '@emilio/culinary'
import { buildGroceryUpdateArgs } from '$lib/firebase/client'
import { createInitialTestRecipes } from '$lib/firebase/test-fixtures'
import {
  buildGroceryPatch,
  findMealsNotOnList,
  formatGrocerySources,
  formatWeekRange,
  getWeekRelativeLabel,
  groupGroceryItemsByAisle,
  shiftWeekIso,
} from './grocery-sync'

function recipesMap(): Record<string, RecipeDoc> {
  const map: Record<string, RecipeDoc> = {}
  for (const recipe of createInitialTestRecipes()) {
    map[recipe.id] = recipe
  }
  return map
}

function makeMeal(
  recipeId: string,
  overrides: Partial<PlannedMeal> = {},
): PlannedMeal {
  return {
    recipeId,
    day: null,
    servingsMultiplier: 1,
    isCooked: false,
    addedAt: '2026-12-21T12:00:00.000Z',
    ...overrides,
  }
}

describe('buildGroceryPatch', () => {
  it('emits targeted updates only for changed/removed keys and omits untouched sibling keys', () => {
    const recipes = recipesMap()
    const initialMeals: PlannedMeal[] = [
      makeMeal('recipe-chicken'),
      makeMeal('recipe-legacy'),
    ]

    const initialPatch = buildGroceryPatch(
      undefined,
      initialMeals,
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )
    expect(initialPatch.hasChanges).toBe(true)
    expect(initialPatch.removedKeys).toEqual([])
    expect(initialPatch.set).toBeDefined()

    // Simulate a shopper ticking off yellow onion and flour at the store concurrently.
    const existingWithTicks: Record<string, GroceryItem> = structuredClone(
      initialPatch.nextItemsByKey,
    )
    const onionKey = Object.keys(existingWithTicks).find((k) => k.includes('onion'))!
    const flourKey = Object.keys(existingWithTicks).find((k) => k.includes('flour'))!
    const sausageKey = Object.keys(existingWithTicks).find((k) => k.includes('sausage'))!
    const pepperKey = Object.keys(existingWithTicks).find((k) => k.includes('pepper'))!
    const oilKey = Object.keys(existingWithTicks).find((k) => k.includes('olive oil'))!

    existingWithTicks[onionKey].isChecked = true
    existingWithTicks[flourKey].isChecked = true

    // Remove the legacy sausage recipe while keeping skillet chicken unchanged.
    const nextPatch = buildGroceryPatch(
      existingWithTicks,
      [makeMeal('recipe-chicken')],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    expect(nextPatch.hasChanges).toBe(true)
    // Removed derived items exclusive to recipe-legacy get DELETE markers.
    expect(nextPatch.removedKeys).toEqual(expect.arrayContaining([sausageKey, pepperKey]))
    expect(nextPatch.remove).toEqual(nextPatch.removedKeys)
    // Shared olive oil shrank (4 tbsp -> 2 tbsp), so only olive oil is in set.
    expect(Object.keys(nextPatch.set ?? {})).toEqual([oilKey])
    // Untouched sibling keys (onion, flour, chicken, salt) are completely absent from set and remove!
    expect(nextPatch.set?.[onionKey]).toBeUndefined()
    expect(nextPatch.set?.[flourKey]).toBeUndefined()
    expect(nextPatch.remove).not.toContain(onionKey)
    expect(nextPatch.remove).not.toContain(flourKey)

    // Verify exact Firestore FieldPath args produced for updateDoc.
    const updateEntries = buildGroceryUpdateArgs(existingWithTicks, nextPatch)
    const touchedKeys = updateEntries.map(([path]) => path)
    expect(
      touchedKeys.some((p) => p.isEqual(new FieldPath('itemsByKey', oilKey))),
    ).toBe(true)
    expect(
      updateEntries.some(
        ([p, val]) =>
          p.isEqual(new FieldPath('itemsByKey', sausageKey)) &&
          JSON.stringify(val) === JSON.stringify(deleteField()),
      ),
    ).toBe(true)
    expect(
      updateEntries.some(
        ([p, val]) =>
          p.isEqual(new FieldPath('itemsByKey', pepperKey)) &&
          JSON.stringify(val) === JSON.stringify(deleteField()),
      ),
    ).toBe(true)
    // Sibling keys ticked concurrently at the store are untouched in updateDoc payload.
    expect(
      touchedKeys.some((p) => p.isEqual(new FieldPath('itemsByKey', onionKey))),
    ).toBe(false)
    expect(
      touchedKeys.some((p) => p.isEqual(new FieldPath('itemsByKey', flourKey))),
    ).toBe(false)
  })

  it('returns hasChanges: false when plan and derived items are already in sync', () => {
    const recipes = recipesMap()
    const meals = [makeMeal('recipe-chicken')]
    const first = buildGroceryPatch(undefined, meals, recipes, DEFAULT_PANTRY_STAPLES)

    const second = buildGroceryPatch(
      first.nextItemsByKey,
      meals,
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    expect(second.hasChanges).toBe(false)
    expect(second.changedKeys).toEqual([])
    expect(second.removedKeys).toEqual([])
    expect(second.set).toBeUndefined()
    expect(second.remove).toBeUndefined()
  })

  it('preserves manual:* items and pantry-skip decisions across plan edits', () => {
    const recipes = recipesMap()
    const initial = buildGroceryPatch(
      undefined,
      [makeMeal('recipe-chicken')],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    const existing: Record<string, GroceryItem> = structuredClone(initial.nextItemsByKey)
    const oilKey = Object.keys(existing).find((k) => k.includes('olive oil'))!
    const saltKey = Object.keys(existing).find((k) => k.includes('salt'))!

    // User reviewed pantry staples: has olive oil, needs salt.
    existing[oilKey].pantrySweepReviewed = true
    existing[oilKey].isPantrySkipped = true
    existing[saltKey].pantrySweepReviewed = true
    existing[saltKey].isPantrySkipped = false

    // User also added a manual staple.
    const manualKey = 'manual:oat-milk-1234abcd'
    const manualItem: GroceryItem = {
      key: manualKey,
      name: 'oat milk',
      displayName: 'Oat milk',
      aisle: 'Dairy & Eggs',
      amountText: '1 carton',
      sourceRecipeIds: [],
      sourceBreakdown: [],
      isPantryStaple: false,
      pantrySweepReviewed: false,
      isPantrySkipped: false,
      isChecked: false,
      isManual: true,
      updatedAt: '2026-12-21T12:00:00.000Z',
    }
    existing[manualKey] = manualItem

    // Add second recipe (pasta uses olive oil too) -> olive oil amount changes, but skip choice stays.
    const afterAdd = buildGroceryPatch(
      existing,
      [makeMeal('recipe-chicken'), makeMeal('recipe-pasta')],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    expect(afterAdd.nextItemsByKey[manualKey]).toEqual(manualItem)
    expect(afterAdd.set?.[manualKey]).toBeUndefined()
    expect(afterAdd.remove ?? []).not.toContain(manualKey)

    expect(afterAdd.nextItemsByKey[oilKey].pantrySweepReviewed).toBe(true)
    expect(afterAdd.nextItemsByKey[oilKey].isPantrySkipped).toBe(true)
    expect(afterAdd.nextItemsByKey[saltKey].pantrySweepReviewed).toBe(true)
    expect(afterAdd.nextItemsByKey[saltKey].isPantrySkipped).toBe(false)

    // Removing all meals removes derived items, but keeps manual:* item untouched.
    const afterClear = buildGroceryPatch(
      afterAdd.nextItemsByKey,
      [],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )
    expect(afterClear.nextItemsByKey[manualKey]).toEqual(manualItem)
    expect(afterClear.remove ?? []).not.toContain(manualKey)
    expect(afterClear.remove).toContain(oilKey)
  })

  it('resets isChecked and sets addedDeltaText when a checked item quantity grows', () => {
    const recipes = recipesMap()
    const initial = buildGroceryPatch(
      undefined,
      [makeMeal('recipe-chicken')],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    const existing = structuredClone(initial.nextItemsByKey)
    const chickenKey = Object.keys(existing).find((k) => k.includes('chicken'))!
    const flourKey = Object.keys(existing).find((k) => k.includes('flour'))!

    // Shopper already put 1 lb chicken thighs and 1 cup flour into the cart.
    existing[chickenKey].isChecked = true
    existing[flourKey].isChecked = true

    // Partner adds pasta (which needs another 1 lb chicken thighs, but no flour).
    const updated = buildGroceryPatch(
      existing,
      [makeMeal('recipe-chicken'), makeMeal('recipe-pasta')],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    // Chicken grew from 1 lb -> 2 lb: unchecked and badged with +1 lb.
    expect(updated.set?.[chickenKey]).toBeDefined()
    expect(updated.set?.[chickenKey].isChecked).toBe(false)
    expect(updated.set?.[chickenKey].addedDeltaText).toBe('+1 lb')
    expect(updated.set?.[chickenKey].amountText).toBe('2 lbs')

    // Flour did not change, so it remains checked and completely out of the patch.
    expect(updated.nextItemsByKey[flourKey].isChecked).toBe(true)
    expect(updated.set?.[flourKey]).toBeUndefined()
  })

  it('excludes cooked meals and removes derived keys no longer needed', () => {
    const recipes = recipesMap()
    const initial = buildGroceryPatch(
      undefined,
      [makeMeal('recipe-chicken'), makeMeal('recipe-pasta')],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    const cilantroKey = Object.keys(initial.nextItemsByKey).find((k) => k.includes('cilantro'))!
    const chickenKey = Object.keys(initial.nextItemsByKey).find((k) => k.includes('chicken'))!

    // Mark pasta as cooked.
    const afterCooked = buildGroceryPatch(
      initial.nextItemsByKey,
      [makeMeal('recipe-chicken'), makeMeal('recipe-pasta', { isCooked: true })],
      recipes,
      DEFAULT_PANTRY_STAPLES,
    )

    expect(afterCooked.remove).toContain(cilantroKey)
    expect(afterCooked.set?.[chickenKey]?.amountText).toBe('1 lb')
  })
})

describe('week date helpers', () => {
  it('shifts week ISO Mondays accurately across month and year boundaries', () => {
    expect(shiftWeekIso('2026-12-21', 1)).toBe('2026-12-28')
    expect(shiftWeekIso('2026-12-28', 1)).toBe('2027-01-04')
    expect(shiftWeekIso('2026-01-05', -1)).toBe('2025-12-29')
  })

  it('formats crisp date ranges for same-month and cross-month weeks', () => {
    expect(formatWeekRange('2026-12-21')).toBe('Dec 21 – Dec 27')
    expect(formatWeekRange('2026-12-28')).toBe('Dec 28 – Jan 3')
  })

  it('returns relative week labels for this, next, and last week', () => {
    expect(getWeekRelativeLabel('2026-12-21', '2026-12-21')).toBe('This Week')
    expect(getWeekRelativeLabel('2026-12-28', '2026-12-21')).toBe('Next Week')
    expect(getWeekRelativeLabel('2026-12-14', '2026-12-21')).toBe('Last Week')
    expect(getWeekRelativeLabel('2027-01-04', '2026-12-21')).toBeNull()
  })
})

describe('groupGroceryItemsByAisle', () => {
  const mkItem = (key: string, displayName: string, aisle: string): GroceryItem => ({
    key,
    name: displayName.toLowerCase(),
    displayName,
    aisle,
    amountText: '1',
    sourceRecipeIds: [],
    sourceBreakdown: [],
    isPantryStaple: false,
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: false,
  })

  it('groups items strictly in household aisleOrder and puts unknown aisles under Other', () => {
    const customOrder = ['Pantry', 'Produce', 'Other']
    const items = [
      mkItem('a', 'zucchini', 'Produce'),
      mkItem('b', 'apples', 'Produce'),
      mkItem('c', 'olive oil', 'Pantry'),
      mkItem('d', 'paper towels', 'Household'),
    ]

    const groups = groupGroceryItemsByAisle(items, customOrder)
    expect(groups.map((g) => g.aisle)).toEqual(['Pantry', 'Produce', 'Other'])
    expect(groups[1].items.map((i) => i.displayName)).toEqual(['apples', 'zucchini'])
    expect(groups[2].items.map((i) => i.displayName)).toEqual(['paper towels'])
  })

  it('omits empty aisles from default order', () => {
    const items = [mkItem('a', 'cilantro', 'Produce')]
    const groups = groupGroceryItemsByAisle(items, DEFAULT_AISLE_ORDER)
    expect(groups).toHaveLength(1)
    expect(groups[0].aisle).toBe('Produce')
  })
})

describe('formatGrocerySources', () => {
  it('shows original recipe amounts on store-optimized items while keeping plain titles for legacy items', () => {
    const baseItem: GroceryItem = {
      key: 'parsley',
      name: 'parsley',
      displayName: 'fresh parsley',
      aisle: 'Produce',
      amountText: '1 bunch',
      sourceRecipeIds: ['soup-1', 'meatballs-1'],
      sourceBreakdown: [
        { recipeId: 'soup-1', recipeTitle: 'Corn Soup', amountText: '2 tbsp fresh flat-leaf parsley' },
        { recipeId: 'meatballs-1', recipeTitle: 'Swedish Meatballs', amountText: '1 tbsp fresh parsley' },
      ],
      isPantryStaple: false,
      pantrySweepReviewed: false,
      isPantrySkipped: false,
      isChecked: false,
      isManual: false,
    }

    expect(formatGrocerySources(baseItem)).toBe('Corn Soup · Swedish Meatballs')
    expect(formatGrocerySources({ ...baseItem, isStoreOptimized: true })).toBe(
      'Corn Soup (2 tbsp fresh flat-leaf parsley) · Swedish Meatballs (1 tbsp fresh parsley)',
    )
    expect(formatGrocerySources({ ...baseItem, isManual: true })).toBe('Added manually')
  })
})

describe('findMealsNotOnList', () => {
  const plannedMeal = (recipeId: string, isCooked = false): PlannedMeal => ({
    recipeId,
    day: null,
    servingsMultiplier: 1,
    isCooked,
    addedAt: '2026-12-28T12:00:00.000Z',
  })
  const ready: RecipeDoc = {
    id: 'soup',
    title: 'Soup',
    ingredients: [{ name: 'carrots', amount: '3' }],
  }
  const stew: RecipeDoc = {
    id: 'stew',
    title: 'Grandma’s stew',
    sourceText: '2 lb beef...',
    ingredients: [],
    steps: [],
    normalizationStatus: 'error',
  }

  it('names every planned recipe whose food cannot be on the list, and why', () => {
    const meals = ['soup', 'stew', 'pie', 'gone'].map((id) => plannedMeal(id))
    const pie: RecipeDoc = { ...stew, id: 'pie', title: 'Pie', normalizationStatus: 'pending' }

    expect(
      findMealsNotOnList(meals, { soup: ready, stew, pie }, ['soup', 'stew', 'pie', 'gone']),
    ).toEqual([
      { recipeId: 'stew', title: 'Grandma’s stew', reason: 'no-ingredients' },
      { recipeId: 'pie', title: 'Pie', reason: 'formatting' },
      { recipeId: 'gone', title: '', reason: 'not-found' },
    ])
  })

  it('stays quiet about cooked meals and recipes that are still loading', () => {
    expect(findMealsNotOnList([plannedMeal('stew', true)], { stew }, ['stew'])).toEqual([])
    expect(findMealsNotOnList([plannedMeal('stew')], {}, [])).toEqual([])
  })
})
