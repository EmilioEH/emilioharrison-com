import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockGetFirebaseDb, mockResolveUserFamilyId, mockSyncFamilyRecipeIndex } = vi.hoisted(
  () => ({
    mockGetFirebaseDb: vi.fn(() => ({})),
    mockResolveUserFamilyId: vi.fn(async () => 'fam-1'),
    mockSyncFamilyRecipeIndex: vi.fn(),
  }),
)

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: mockGetFirebaseDb,
  resolveUserFamilyId: mockResolveUserFamilyId,
}))

vi.mock('$lib/server/sync-index', () => ({
  syncFamilyRecipeIndex: mockSyncFamilyRecipeIndex,
}))

import { POST } from './+server'

describe('POST /api/sync-index error sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('returns generic 500 message without raw exception message', async () => {
    mockSyncFamilyRecipeIndex.mockRejectedValue(new Error('INTERNAL_FIRESTORE_TRACE'))

    const res = await POST({
      locals: { session: { uid: 'u1', email: 'u1@example.com', name: 'Chef' } },
      platform: undefined,
    } as unknown as Parameters<typeof POST>[0])
    const text = await res.text()
    const payload = JSON.parse(text) as Record<string, unknown>

    expect(res.status).toBe(500)
    expect(payload).toEqual({ error: 'Failed to sync recipe index' })
    expect(text).not.toContain('INTERNAL_FIRESTORE_TRACE')
  })
})
