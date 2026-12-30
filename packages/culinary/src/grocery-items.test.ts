import { describe, expect, it } from 'vitest'
import { mergeGroceryItemsByKey } from './consolidate-grocery'
import { usableGroceryItems } from './grocery-items'
import { isGroceryListFreshForPlan } from './smart-grocery-core'
import type { GroceryItem } from './types'

const SIG = 'v1:1234abcd'

function item(key: string, overrides: Partial<GroceryItem> = {}): GroceryItem {
  return {
    key,
    name: key,
    displayName: key,
    aisle: 'Produce',
    quantity: 1,
    unit: 'piece',
    family: 'count',
    amountText: '1',
    sourceRecipeIds: ['soup'],
    sourceBreakdown: [{ recipeId: 'soup', recipeTitle: 'Soup', amountText: '1' }],
    isPantryStaple: false,
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: false,
    isStoreOptimized: true,
    planSignature: SIG,
    ...overrides,
  }
}

/** What the database holds after a check mark arrives for a row that is already gone. */
const lateCheckMark = { isChecked: true, updatedAt: '2026-12-30T12:00:00.000Z' } as GroceryItem

describe('grocery rows left behind by a late check mark', () => {
  it('drops rows without a name and keeps the rest', () => {
    const rows = {
      carrot: item('carrot'),
      onion: lateCheckMark,
      blank: { ...item('blank'), displayName: '  ' },
      nothing: null as unknown as GroceryItem,
    }
    expect(Object.keys(usableGroceryItems(rows))).toEqual(['carrot'])
    expect(usableGroceryItems(undefined)).toEqual({})
  })

  it('fills in missing details on a named row so the list can still be drawn', () => {
    const { milk } = usableGroceryItems({
      milk: { displayName: 'Milk', isManual: true } as GroceryItem,
    })
    expect(milk).toMatchObject({
      key: 'milk',
      name: 'milk',
      displayName: 'Milk',
      aisle: 'Other',
      amountText: '',
      sourceRecipeIds: [],
      sourceBreakdown: [],
      isChecked: false,
      isManual: true,
    })
  })

  it('does not crash or force a rebuild when checking if the list is up to date', () => {
    const rows = { carrot: item('carrot'), onion: lateCheckMark }
    expect(isGroceryListFreshForPlan(rows, SIG)).toBe(true)
    expect(isGroceryListFreshForPlan({ onion: lateCheckMark }, 'empty')).toBe(true)
  })

  it('cleans the leftover row out when the list is rebuilt', () => {
    const { nextItemsByKey, removedKeys } = mergeGroceryItemsByKey(
      { carrot: item('carrot', { isChecked: true }), onion: lateCheckMark },
      [item('carrot')],
    )
    expect(Object.keys(nextItemsByKey)).toEqual(['carrot'])
    expect(nextItemsByKey.carrot.isChecked).toBe(true)
    expect(removedKeys).toEqual(['onion'])
  })

  it('replaces the leftover row with a full one when that food is back on the list', () => {
    const { nextItemsByKey, changedKeys } = mergeGroceryItemsByKey({ onion: lateCheckMark }, [
      item('onion'),
    ])
    expect(nextItemsByKey.onion.displayName).toBe('onion')
    expect(changedKeys).toEqual(['onion'])
  })
})
