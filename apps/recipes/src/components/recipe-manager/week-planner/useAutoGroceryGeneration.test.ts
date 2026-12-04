import { renderHook } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useAutoGroceryGeneration } from './useAutoGroceryGeneration'
import type { GroceryList } from '../../../lib/types'

const trigger = vi.hoisted(() => vi.fn())
vi.mock('../../../lib/services/grocery-service', () => ({ triggerGroceryGeneration: trigger }))

const base = {
  active: true,
  signedIn: true,
  familyReady: true,
  scopeId: 'fam',
  listId: 'fam_2026-11-30',
  weekStart: '2026-11-30',
  recipes: [{ id: 'a' }, { id: 'b' }],
  scope: [{ id: 'a' }, { id: 'b' }],
  resolved: true,
  readError: false,
  processing: false,
  stuck: false,
}

const failed = { status: 'error', ingredients: [] } as unknown as GroceryList

describe('useAutoGroceryGeneration', () => {
  beforeEach(() => trigger.mockClear())

  it('does not keep re-generating a list whose generation failed', () => {
    const { rerender } = renderHook((props) => useAutoGroceryGeneration(props), {
      initialProps: { ...base, list: null as GroceryList | null },
    })
    expect(trigger).toHaveBeenCalledTimes(1)

    // The failure lands on the document; the list still has no signature.
    rerender({ ...base, list: failed })
    rerender({ ...base, list: { ...failed } })
    rerender({ ...base, list: { ...failed }, recipes: [...base.recipes] })

    expect(trigger).toHaveBeenCalledTimes(1)
  })

  it('tries again once when the week actually changes', () => {
    const { rerender } = renderHook((props) => useAutoGroceryGeneration(props), {
      initialProps: { ...base, list: failed as GroceryList | null },
    })
    expect(trigger).toHaveBeenCalledTimes(1)

    const changed = [...base.scope, { id: 'c' }]
    rerender({ ...base, list: failed, scope: changed, recipes: changed })
    rerender({ ...base, list: { ...failed }, scope: changed, recipes: changed })

    expect(trigger).toHaveBeenCalledTimes(2)
  })
})
