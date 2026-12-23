import { describe, expect, it, vi } from 'vitest'

const mockGetFirebaseDb = vi.fn()
const mockResolveUserFamilyId = vi.fn()
const mockGetEnv = vi.fn()
const mockGenerateGroceryForHousehold = vi.fn()

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: (...args: unknown[]) => mockGetFirebaseDb(...args),
  resolveUserFamilyId: (...args: unknown[]) => mockResolveUserFamilyId(...args),
}))

vi.mock('$lib/server/env', () => ({
  getEnv: (...args: unknown[]) => mockGetEnv(...args),
}))

vi.mock('$lib/server/generate-grocery', () => ({
  generateGroceryForHousehold: (...args: unknown[]) => mockGenerateGroceryForHousehold(...args),
}))

import { POST } from './+server'

function makeEvent(overrides: {
  session?: { uid: string } | null
  body?: unknown
  platform?: App.Platform
}) {
  return {
    request: new Request('https://emilioharrison.com/protected/meals/api/grocery/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(overrides.body ?? { weekStartDate: '2026-12-21' }),
    }),
    locals: { session: overrides.session === undefined ? { uid: 'uid-1' } : overrides.session },
    platform: overrides.platform,
  } as unknown as Parameters<typeof POST>[0]
}

describe('POST /api/grocery/generate', () => {
  it('returns 401 when unauthenticated', async () => {
    const res = await POST(makeEvent({ session: null }))
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Unauthorized' })
  })

  it('returns 403 when user has no household', async () => {
    mockGetFirebaseDb.mockReturnValue({})
    mockResolveUserFamilyId.mockResolvedValue(null)
    const res = await POST(makeEvent({}))
    expect(res.status).toBe(403)
  })

  it('forwards weekStartDate, force flag, and GEMINI_API_KEY to generateGroceryForHousehold', async () => {
    const fakeDb = { fake: true }
    mockGetFirebaseDb.mockReturnValue(fakeDb)
    mockResolveUserFamilyId.mockResolvedValue('fam-1')
    mockGetEnv.mockReturnValue('gemini-secret')
    mockGenerateGroceryForHousehold.mockResolvedValue({
      status: 200,
      body: {
        status: 'complete',
        weekStartDate: '2026-12-21',
        planSignature: 'v1:1234abcd',
        itemCount: 12,
      },
    })

    const res = await POST(
      makeEvent({ body: { weekStartDate: '2026-12-21', force: true } }),
    )

    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      status: 'complete',
      weekStartDate: '2026-12-21',
      planSignature: 'v1:1234abcd',
      itemCount: 12,
    })
    expect(mockGenerateGroceryForHousehold).toHaveBeenCalledWith({
      db: fakeDb,
      familyId: 'fam-1',
      weekStartDate: '2026-12-21',
      geminiApiKey: 'gemini-secret',
      force: true,
    })
  })
})
