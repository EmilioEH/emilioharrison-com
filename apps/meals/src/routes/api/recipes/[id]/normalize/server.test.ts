import { beforeEach, describe, expect, it, vi } from 'vitest'

const {
  mockGetFirebaseDb,
  mockResolveUserFamilyId,
  mockGetEnv,
  mockNormalizeRecipeForHousehold,
} = vi.hoisted(() => ({
  mockGetFirebaseDb: vi.fn(),
  mockResolveUserFamilyId: vi.fn(),
  mockGetEnv: vi.fn(),
  mockNormalizeRecipeForHousehold: vi.fn(),
}))

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: mockGetFirebaseDb,
  resolveUserFamilyId: mockResolveUserFamilyId,
}))

vi.mock('$lib/server/env', () => ({
  getEnv: mockGetEnv,
}))

vi.mock('$lib/server/normalize-recipe', () => ({
  normalizeRecipeForHousehold: mockNormalizeRecipeForHousehold,
}))

import { POST } from './+server'

function makeEvent(overrides: {
  id?: string
  session?: { uid: string; email?: string; name?: string } | null
  body?: unknown
}) {
  return {
    params: { id: overrides.id ?? 'rec-1' },
    request: new Request('https://emilioharrison.com/protected/meals/api/recipes/rec-1/normalize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(overrides.body ?? {}),
    }),
    locals: { session: overrides.session ?? null },
    platform: undefined,
  } as unknown as Parameters<typeof POST>[0]
}

describe('POST /api/recipes/[id]/normalize', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when unauthenticated', async () => {
    const res = await POST(makeEvent({ session: null }))
    expect(res.status).toBe(401)
    expect(mockGetFirebaseDb).not.toHaveBeenCalled()
  })

  it('returns 403 when user has no household', async () => {
    mockGetFirebaseDb.mockReturnValue({})
    mockResolveUserFamilyId.mockResolvedValue(null)

    const res = await POST(makeEvent({ session: { uid: 'user-1' } }))
    expect(res.status).toBe(403)
    expect(mockNormalizeRecipeForHousehold).not.toHaveBeenCalled()
  })

  it('delegates to normalizeRecipeForHousehold and returns its status and payload', async () => {
    const fakeDb = { projectId: 'test-proj' }
    mockGetFirebaseDb.mockReturnValue(fakeDb)
    mockResolveUserFamilyId.mockResolvedValue('fam-1')
    mockGetEnv.mockReturnValue('gem-key')
    mockNormalizeRecipeForHousehold.mockResolvedValue({
      status: 200,
      body: { status: 'complete', recipe: { id: 'rec-1', title: 'Soup' } },
    })

    const res = await POST(makeEvent({ session: { uid: 'user-1' }, body: { force: true } }))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      status: 'complete',
      recipe: { id: 'rec-1', title: 'Soup' },
    })
    expect(mockNormalizeRecipeForHousehold).toHaveBeenCalledWith({
      db: fakeDb,
      familyId: 'fam-1',
      recipeId: 'rec-1',
      geminiApiKey: 'gem-key',
      force: true,
    })
  })
})
