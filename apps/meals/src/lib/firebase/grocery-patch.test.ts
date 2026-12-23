import { describe, expect, it, vi } from 'vitest'
import { deleteField, FieldPath } from 'firebase/firestore'
import type { GroceryItem, GroceryListDoc } from '@emilio/culinary'
import { buildGroceryUpdateArgs } from './client'
import { createMockBackend, TEST_FAMILY_ID } from './test-fixtures'

function makeItem(key: string, displayName: string): GroceryItem {
  return {
    key,
    name: displayName.toLowerCase(),
    displayName,
    aisle: 'Produce',
    amountText: '2',
    sourceRecipeIds: ['recipe-1'],
    sourceBreakdown: [{ recipeId: 'recipe-1', recipeTitle: 'Skillet Chicken', amountText: '2' }],
    isPantryStaple: false,
    pantrySweepReviewed: false,
    isPantrySkipped: false,
    isChecked: false,
    isManual: false,
    updatedAt: '2026-12-22T00:00:00.000Z',
  }
}

describe('buildGroceryUpdateArgs', () => {
  it('skips partial field updates for keys concurrently deleted from remote itemsByKey', () => {
    const existing: Record<string, GroceryItem> = {
      'produce::onion': makeItem('produce::onion', 'Yellow Onion'),
    }

    const entries = buildGroceryUpdateArgs(existing, {
      fields: [
        {
          key: 'produce::deleted-cilantro',
          fields: { isChecked: true, updatedAt: '2026-12-22T01:00:00.000Z' },
        },
      ],
    })

    expect(entries).toEqual([])
  })

  it('skips partial field updates when remote itemsByKey is undefined', () => {
    const entries = buildGroceryUpdateArgs(undefined, {
      fields: [{ key: 'produce::onion', fields: { isChecked: true } }],
    })

    expect(entries).toEqual([])
  })

  it('emits FieldPath updates and deleteField sentinels for existing keys only', () => {
    const existing: Record<string, GroceryItem> = {
      'produce::onion': makeItem('produce::onion', 'Yellow Onion'),
    }

    const entries = buildGroceryUpdateArgs(existing, {
      fields: [
        {
          key: 'produce::onion',
          fields: { isChecked: true, addedDeltaText: undefined },
        },
        {
          key: 'produce::missing',
          fields: { isChecked: true },
        },
      ],
    })

    expect(entries).toHaveLength(2)
    expect(entries[0][0].isEqual(new FieldPath('itemsByKey', 'produce::onion', 'isChecked'))).toBe(
      true,
    )
    expect(entries[0][1]).toBe(true)
    expect(
      entries[1][0].isEqual(new FieldPath('itemsByKey', 'produce::onion', 'addedDeltaText')),
    ).toBe(true)
    expect(entries[1][1]).toEqual(deleteField())
  })

  it('skips fields targeting a key that is also removed in the same patch', () => {
    const existing: Record<string, GroceryItem> = {
      'produce::onion': makeItem('produce::onion', 'Yellow Onion'),
    }

    const entries = buildGroceryUpdateArgs(existing, {
      fields: [{ key: 'produce::onion', fields: { isChecked: true } }],
      remove: ['produce::onion'],
    })

    expect(entries).toHaveLength(1)
    expect(entries[0][0].isEqual(new FieldPath('itemsByKey', 'produce::onion'))).toBe(true)
    expect(entries[0][1]).toEqual(deleteField())
  })
})

describe('mock backend applyGroceryPatch concurrent-delete guard', () => {
  it('does not materialize a stub or emit when patching a concurrently deleted key', async () => {
    const backend = createMockBackend()
    const weekId = '2026-12-21'
    const onion = makeItem('produce::onion', 'Yellow Onion')
    const cilantro = makeItem('produce::cilantro', 'Fresh Cilantro')

    await backend.saveGroceryList(TEST_FAMILY_ID, weekId, {
      [onion.key]: onion,
      [cilantro.key]: cilantro,
    })

    // Simulate a second client deleting cilantro from the list.
    await backend.applyGroceryPatch(TEST_FAMILY_ID, weekId, {
      remove: [cilantro.key],
    })

    const onNext = vi.fn<(doc: GroceryListDoc | null) => void>()
    const unsub = backend.subscribeGroceryList(TEST_FAMILY_ID, weekId, onNext)
    expect(onNext).toHaveBeenCalledTimes(1)

    // Stale client attempts to check off cilantro using its stale local fallback doc.
    const staleFallback: GroceryListDoc = {
      weekStartDate: weekId,
      updatedAt: '2026-12-22T00:00:00.000Z',
      itemsByKey: { [onion.key]: onion, [cilantro.key]: cilantro },
    }
    await backend.applyGroceryPatch(
      TEST_FAMILY_ID,
      weekId,
      { fields: [{ key: cilantro.key, fields: { isChecked: true } }] },
      staleFallback,
    )

    // No stub created, no spurious update emitted.
    expect(onNext).toHaveBeenCalledTimes(1)
    const latestDoc = onNext.mock.calls[0][0]
    expect(latestDoc?.itemsByKey[cilantro.key]).toBeUndefined()
    expect(latestDoc?.itemsByKey[onion.key]?.displayName).toBe('Yellow Onion')

    unsub()
  })
})
