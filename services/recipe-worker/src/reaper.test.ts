import { describe, it, expect, vi } from 'vitest'
import { isStale, sweepStuckJobs } from './reaper'
import type { WorkerStore } from './types'

describe('isStale', () => {
  const now = new Date('2026-07-20T00:10:00.000Z').getTime()

  it('is not stale within the deadline', () => {
    // claimed 5 min ago, deadline 10 min
    expect(isStale('2026-07-20T00:05:00.000Z', now, 10 * 60_000)).toBe(false)
  })

  it('is stale past the deadline', () => {
    // claimed 15 min ago, deadline 10 min
    expect(isStale('2026-07-19T23:55:00.000Z', now, 10 * 60_000)).toBe(true)
  })

  it('treats a missing or invalid claim timestamp as stale', () => {
    expect(isStale(undefined, now, 10 * 60_000)).toBe(true)
    expect(isStale('not-a-date', now, 10 * 60_000)).toBe(true)
  })
})

describe('sweepStuckJobs', () => {
  it('sweeps all three queues and logs rescued counts', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const store = {
      reapStuckGrocery: vi.fn(async () => 1),
      reapStuckImports: vi.fn(async () => 2),
      reapStuckNormalizations: vi.fn(async () => 3),
    } as unknown as WorkerStore

    await sweepStuckJobs(store, 600_000, 1234)

    expect(store.reapStuckGrocery).toHaveBeenCalledWith(600_000, 1234)
    expect(store.reapStuckImports).toHaveBeenCalledWith(600_000, 1234)
    expect(store.reapStuckNormalizations).toHaveBeenCalledWith(600_000, 1234)
    expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('3 stuck normalization job(s)'))
    warnSpy.mockRestore()
  })

  it('does not throw when the reaper query fails', async () => {
    const store = {
      reapStuckGrocery: vi.fn(async () => {
        throw new Error('firestore blip')
      }),
      reapStuckImports: vi.fn(async () => 0),
      reapStuckNormalizations: vi.fn(async () => 0),
    } as unknown as WorkerStore

    await expect(sweepStuckJobs(store, 600_000, Date.now())).resolves.toBeUndefined()
    expect(store.reapStuckGrocery).toHaveBeenCalledWith(600_000, expect.any(Number))
  })

  it('still sweeps imports and normalizations when the grocery sweep throws — one queue must not strand the others', async () => {
    const store = {
      reapStuckGrocery: vi.fn(async () => {
        throw new Error('firestore blip')
      }),
      reapStuckImports: vi.fn(async () => 1),
      reapStuckNormalizations: vi.fn(async () => 2),
    } as unknown as WorkerStore

    await sweepStuckJobs(store, 600_000, Date.now())

    expect(store.reapStuckImports).toHaveBeenCalled()
    expect(store.reapStuckNormalizations).toHaveBeenCalled()
  })

  it('does not throw when normalization sweep throws and still sweeps earlier queues', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
    const store = {
      reapStuckGrocery: vi.fn(async () => 0),
      reapStuckImports: vi.fn(async () => 0),
      reapStuckNormalizations: vi.fn(async () => {
        throw new Error('normalization query failed')
      }),
    } as unknown as WorkerStore

    await expect(sweepStuckJobs(store, 600_000, Date.now())).resolves.toBeUndefined()
    expect(errorSpy).toHaveBeenCalledWith(
      '[worker] reaper normalization sweep failed:',
      expect.any(Error),
    )
    errorSpy.mockRestore()
  })
})
