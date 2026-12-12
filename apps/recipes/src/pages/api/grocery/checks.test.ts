import { describe, it, expect, vi, beforeEach, afterAll } from 'vitest'
import type { APIContext, AstroCookies } from 'astro'

const { getDocument, setDocument, updateDocument } = vi.hoisted(() => ({
  getDocument: vi.fn(),
  setDocument: vi.fn(),
  updateDocument: vi.fn(),
}))

vi.mock('../../../lib/firebase-server', () => ({
  db: { getDocument, setDocument, updateDocument },
}))

import { POST } from './checks'
import { createSessionToken, SESSION_COOKIE_NAME } from '../../../lib/session'

const TEST_SECRET = 'grocery-checks-test-secret'
vi.stubEnv('SESSION_SECRET', TEST_SECRET)
afterAll(() => vi.unstubAllEnvs())

function fakeCookies(userId: string | null): AstroCookies {
  const token = userId ? createSessionToken(TEST_SECRET, { uid: userId }) : null
  return {
    get: (name: string) => (name === SESSION_COOKIE_NAME && token ? { value: token } : undefined),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } as any
}

function call(body: unknown, userId: string | null = 'user-1') {
  return POST({
    request: new Request('http://test/api/grocery/checks', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
    cookies: fakeCookies(userId),
    locals: {},
  } as unknown as APIContext)
}

describe('POST /api/grocery/checks', () => {
  beforeEach(() => {
    getDocument.mockReset()
    setDocument.mockReset()
    updateDocument.mockReset()
  })

  it('rejects a signed-out caller', async () => {
    const res = await call({ weekStartDate: '2026-12-07', action: 'clear' }, null)
    expect(res.status).toBe(401)
  })

  it('ticks a row on the family list for that week', async () => {
    getDocument.mockImplementation(async (collection: string) =>
      collection === 'users'
        ? { familyId: 'fam-1' }
        : { id: 'fam-1_2026-12-07', ingredients: [], checkedKeys: ['onion|piece'] },
    )
    const res = await call({
      weekStartDate: '2026-12-07',
      action: 'set',
      keys: ['celery|stalk'],
      checked: true,
    })
    expect(res.status).toBe(200)
    expect(updateDocument).toHaveBeenCalledWith('grocery_lists', 'fam-1_2026-12-07', {
      checkedKeys: ['onion|piece', 'celery|stalk'],
    })
  })

  it('creates the week’s list when ticking the Raw list before any Smart list exists', async () => {
    getDocument.mockImplementation(async (collection: string) =>
      collection === 'users' ? {} : null,
    )
    await call({ weekStartDate: '2026-12-07', action: 'set', keys: ['egg|piece'], checked: true })
    const [, id, doc] = setDocument.mock.calls[0]
    expect(id).toBe('user-1_2026-12-07')
    expect(doc.checkedKeys).toEqual(['egg|piece'])
    expect(doc.sourceRecipeIds).toBeUndefined()
  })

  it('rejects a malformed request', async () => {
    getDocument.mockResolvedValue({})
    expect((await call({ weekStartDate: 'next week', action: 'clear' })).status).toBe(400)
    expect((await call({ weekStartDate: '2026-12-07', action: 'set', keys: [] })).status).toBe(400)
  })
})
