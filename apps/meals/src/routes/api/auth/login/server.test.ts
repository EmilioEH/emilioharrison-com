import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockGetEnv, mockGetEmailList, mockGetFirebaseDb, mockVerifyFirebaseToken } = vi.hoisted(
  () => ({
    mockGetEnv: vi.fn(() => 'fake-api-key'),
    mockGetEmailList: vi.fn(() => []),
    mockGetFirebaseDb: vi.fn(),
    mockVerifyFirebaseToken: vi.fn(),
  }),
)

vi.mock('$lib/server/env', () => ({
  getEnv: mockGetEnv,
  getEmailList: mockGetEmailList,
}))

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: mockGetFirebaseDb,
}))

vi.mock('$lib/server/auth-login', () => ({
  verifyFirebaseToken: mockVerifyFirebaseToken,
  getUserStatus: vi.fn(),
  processPendingInvites: vi.fn(),
  upsertUser: vi.fn(),
}))

import { POST } from './+server'

function makeEvent(body: unknown) {
  return {
    request: new Request('https://example.com/protected/meals/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
    cookies: { set: vi.fn() },
    platform: undefined,
    url: new URL('https://example.com/protected/meals/api/auth/login'),
  } as unknown as Parameters<typeof POST>[0]
}

describe('POST /api/auth/login error sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetEnv.mockReturnValue('fake-api-key')
  })

  it('does not leak upstream Firebase error body on 401', async () => {
    mockVerifyFirebaseToken.mockRejectedValue(
      new Error('Firebase verification failed: 400 - {"error":{"message":"INTERNAL_UPSTREAM_BODY"}}'),
    )

    const res = await POST(makeEvent({ idToken: 'bad-token' }))
    const text = await res.text()
    const payload = JSON.parse(text) as Record<string, unknown>

    expect(res.status).toBe(401)
    expect(payload).toEqual({ error: 'Invalid or expired token' })
    expect(text).not.toContain('INTERNAL_UPSTREAM_BODY')
    expect(text).not.toContain('Firebase verification failed')
    expect('details' in payload).toBe(false)
  })

  it('does not leak internal exception message on 500', async () => {
    mockVerifyFirebaseToken.mockResolvedValue({
      localId: 'u1',
      email: 'chef@example.com',
      displayName: 'Chef',
    })
    mockGetFirebaseDb.mockImplementation(() => {
      throw new Error('SECRET_SERVICE_ACCOUNT_PARSE_ERROR')
    })

    const res = await POST(makeEvent({ idToken: 'valid-token' }))
    const text = await res.text()
    const payload = JSON.parse(text) as Record<string, unknown>

    expect(res.status).toBe(500)
    expect(payload).toEqual({ error: 'Authentication failed' })
    expect(text).not.toContain('SECRET_SERVICE_ACCOUNT_PARSE_ERROR')
    expect('details' in payload).toBe(false)
  })
})
