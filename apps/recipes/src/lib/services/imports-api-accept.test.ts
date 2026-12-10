import { describe, it, expect, vi, beforeEach } from 'vitest'
import { acceptImportJob, savedRecipeForImport } from './imports-api'

describe('acceptImportJob (no duplicate recipe when marking fails)', () => {
  beforeEach(() => localStorage.clear())

  it('forgets the saved recipe once the job is marked accepted', async () => {
    global.fetch = vi.fn().mockResolvedValue({ ok: true }) as unknown as typeof fetch
    expect(await acceptImportJob('job1', 'recipe1', 0)).toBe(true)
    expect(savedRecipeForImport('job1')).toBeUndefined()
  })

  it('retries, and remembers the saved recipe if marking keeps failing', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false })
    global.fetch = fetchMock as unknown as typeof fetch
    expect(await acceptImportJob('job2', 'recipe2', 0)).toBe(false)
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(savedRecipeForImport('job2')).toBe('recipe2')
  })

  it('succeeds on a later attempt after a blip', async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ ok: true })
    global.fetch = fetchMock as unknown as typeof fetch
    expect(await acceptImportJob('job3', 'recipe3', 0)).toBe(true)
    expect(savedRecipeForImport('job3')).toBeUndefined()
  })
})
