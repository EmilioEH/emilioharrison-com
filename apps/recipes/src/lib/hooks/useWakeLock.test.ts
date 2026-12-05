import { renderHook } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { useWakeLock } from './useWakeLock'

function installWakeLock() {
  const release = vi.fn(() => Promise.resolve())
  const request = vi.fn(() => Promise.resolve({ released: false, release }))
  Object.defineProperty(navigator, 'wakeLock', { value: { request }, configurable: true })
  return { request, release }
}

describe('useWakeLock', () => {
  afterEach(() => {
    // @ts-expect-error -- test cleanup of an injected property
    delete navigator.wakeLock
  })

  it('requests a screen lock while active and releases it on unmount', async () => {
    const { request, release } = installWakeLock()
    const { unmount } = renderHook(() => useWakeLock(true))
    await vi.waitFor(() => expect(request).toHaveBeenCalledWith('screen'))
    unmount()
    await vi.waitFor(() => expect(release).toHaveBeenCalled())
  })

  it('does nothing when inactive or unsupported', () => {
    const { request } = installWakeLock()
    renderHook(() => useWakeLock(false))
    expect(request).not.toHaveBeenCalled()
    // @ts-expect-error -- simulate an unsupported browser
    delete navigator.wakeLock
    expect(() => renderHook(() => useWakeLock(true))).not.toThrow()
  })
})
