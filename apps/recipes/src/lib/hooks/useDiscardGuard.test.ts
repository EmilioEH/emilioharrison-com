import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'

const confirmMock = vi.fn()
vi.mock('../dialogStore', () => ({ confirm: (...args: unknown[]) => confirmMock(...args) }))

import { useDiscardGuard } from './useDiscardGuard'

describe('useDiscardGuard', () => {
  beforeEach(() => confirmMock.mockReset())

  it('closes straight away when nothing would be lost', async () => {
    const { result } = renderHook(() => useDiscardGuard())
    const close = vi.fn()
    await act(() => result.current.guardClose(close))
    expect(confirmMock).not.toHaveBeenCalled()
    expect(close).toHaveBeenCalled()
  })

  it('asks first when there are unsaved changes, and stays open on Cancel', async () => {
    const { result } = renderHook(() => useDiscardGuard())
    const close = vi.fn()
    act(() => result.current.setDirty(true))
    confirmMock.mockResolvedValueOnce(false)
    await act(() => result.current.guardClose(close))
    expect(close).not.toHaveBeenCalled()

    confirmMock.mockResolvedValueOnce(true)
    await act(() => result.current.guardClose(close))
    expect(close).toHaveBeenCalledTimes(1)
  })
})
