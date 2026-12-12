import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act, waitFor } from '@testing-library/react'
import { useGroceryChecks } from './useGroceryChecks'

describe('useGroceryChecks', () => {
  beforeEach(() => vi.restoreAllMocks())

  it('shows a tick at once and sends it for the week', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true })
    global.fetch = fetchMock as unknown as typeof fetch
    const { result } = renderHook(() => useGroceryChecks('2026-12-07', []))

    act(() => result.current.toggle('onion|piece'))
    expect(result.current.checked.has('onion|piece')).toBe(true)
    await waitFor(() => expect(fetchMock).toHaveBeenCalled())
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({
      weekStartDate: '2026-12-07',
      action: 'set',
      keys: ['onion|piece'],
      checked: true,
    })
  })

  it('rolls a tick back when it could not be saved', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: false }) as unknown as typeof fetch
    const { result } = renderHook(() => useGroceryChecks('2026-12-07', []))
    act(() => result.current.toggle('onion|piece'))
    await waitFor(() => expect(result.current.checked.has('onion|piece')).toBe(false))
  })

  it('follows ticks made on the other phone', () => {
    const { result, rerender } = renderHook(
      ({ stored }) => useGroceryChecks('2026-12-07', stored),
      {
        initialProps: { stored: [] as string[] },
      },
    )
    rerender({ stored: ['egg|piece'] })
    expect(result.current.checked.has('egg|piece')).toBe(true)
  })
})
