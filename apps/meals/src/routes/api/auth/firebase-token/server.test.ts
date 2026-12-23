import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockGetFirebaseDb, mockResolveUserFamilyId } = vi.hoisted(() => ({
  mockGetFirebaseDb: vi.fn(),
  mockResolveUserFamilyId: vi.fn(async () => 'fam-1'),
}))

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: mockGetFirebaseDb,
  resolveUserFamilyId: mockResolveUserFamilyId,
}))

import { GET } from './+server'

describe('GET /api/auth/firebase-token error sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('returns generic 500 message without raw exception details', async () => {
    mockGetFirebaseDb.mockReturnValue({
      createCustomToken: vi.fn(async () => {
        throw new Error('PRIVATE_KEY_SIGNING_FAILURE')
      }),
    })

    const res = await GET({
      locals: { session: { uid: 'u1', email: 'u1@example.com', name: 'Chef' } },
      platform: undefined,
    } as unknown as Parameters<typeof GET>[0])
    const text = await res.text()
    const payload = JSON.parse(text) as Record<string, unknown>

    expect(res.status).toBe(500)
    expect(payload).toEqual({ error: 'Failed to issue database token' })
    expect(text).not.toContain('PRIVATE_KEY_SIGNING_FAILURE')
    expect('details' in payload).toBe(false)
  })
})
