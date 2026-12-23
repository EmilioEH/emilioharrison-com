import { createHmac } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  clearSessionCookies,
  createSessionToken,
  getSessionFromCookies,
  SESSION_COOKIE_NAME,
  verifySessionToken,
} from './session'

function makeCookieJar(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial))
  const deleted: Array<{ name: string; options?: { path?: string } }> = []
  return {
    store,
    deleted,
    get: (name: string) => {
      const value = store.get(name)
      return value !== undefined ? { name, value } : undefined
    },
    delete: (name: string, options?: { path?: string }) => {
      store.delete(name)
      deleted.push({ name, options })
    },
  }
}

describe('session', () => {
  const secret = 'super-secret-signing-key-for-tests'
  const origTestMode = process.env.PUBLIC_TEST_MODE
  const origSecret = process.env.SESSION_SECRET

  afterEach(() => {
    if (origTestMode === undefined) delete process.env.PUBLIC_TEST_MODE
    else process.env.PUBLIC_TEST_MODE = origTestMode
    if (origSecret === undefined) delete process.env.SESSION_SECRET
    else process.env.SESSION_SECRET = origSecret
    vi.useRealTimers()
  })

  it('creates tokens matching apps/recipes base64url(json).hmacSha256Hex format', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-22T12:00:00.000Z'))

    const token = createSessionToken(
      secret,
      { uid: 'user-123', email: 'chef@example.com', name: 'Emilio' },
      3600,
    )

    const [encoded, signature] = token.split('.')
    expect(encoded).toBeTruthy()
    expect(signature).toMatch(/^[0-9a-f]{64}$/)

    const expectedSig = createHmac('sha256', secret).update(encoded).digest('hex')
    expect(signature).toBe(expectedSig)

    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'))
    expect(decoded).toEqual({
      uid: 'user-123',
      email: 'chef@example.com',
      name: 'Emilio',
      exp: Math.floor(Date.now() / 1000) + 3600,
    })

    expect(verifySessionToken(secret, token)).toEqual(decoded)
  })

  it('accepts a token independently minted using apps/recipes HMAC format', () => {
    const payload = {
      uid: 'recipes-uid',
      email: 'family@example.com',
      name: 'Family Cook',
      exp: Math.floor(Date.now() / 1000) + 600,
    }
    const encoded = Buffer.from(JSON.stringify(payload), 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    const sig = createHmac('sha256', secret).update(encoded).digest('hex')

    expect(verifySessionToken(secret, `${encoded}.${sig}`)).toEqual(payload)
  })

  it('rejects expired, tampered, malformed, or wrong-secret tokens', () => {
    const expired = createSessionToken(secret, { uid: 'u1' }, -10)
    expect(verifySessionToken(secret, expired)).toBeNull()

    const valid = createSessionToken(secret, { uid: 'u1', name: 'A' }, 600)
    expect(verifySessionToken('wrong-secret', valid)).toBeNull()

    const [encoded, sig] = valid.split('.')
    const forgedPayload = Buffer.from(
      JSON.stringify({ uid: 'admin', exp: Math.floor(Date.now() / 1000) + 600 }),
    ).toString('base64url')
    expect(verifySessionToken(secret, `${forgedPayload}.${sig}`)).toBeNull()
    expect(verifySessionToken(secret, `${encoded}.00${sig.slice(2)}`)).toBeNull()
    expect(verifySessionToken(secret, 'no-dot-token')).toBeNull()
    expect(verifySessionToken(secret, `.${sig}`)).toBeNull()

    const emptyUidEncoded = Buffer.from(
      JSON.stringify({ uid: '', exp: Math.floor(Date.now() / 1000) + 600 }),
    ).toString('base64url')
    const emptyUidSig = createHmac('sha256', secret).update(emptyUidEncoded).digest('hex')
    expect(verifySessionToken(secret, `${emptyUidEncoded}.${emptyUidSig}`)).toBeNull()
  })

  it('resolves session from signed cookie and respects PUBLIC_TEST_MODE fallback', () => {
    process.env.SESSION_SECRET = secret
    delete process.env.PUBLIC_TEST_MODE

    const token = createSessionToken(secret, { uid: 'u-signed', email: 's@example.com' }, 600)
    const signedJar = makeCookieJar({ [SESSION_COOKIE_NAME]: token })
    expect(getSessionFromCookies(signedJar)?.uid).toBe('u-signed')

    const forgedJar = makeCookieJar({ site_user: 'TestUser', site_email: 't@example.com' })
    expect(getSessionFromCookies(forgedJar)).toBeNull()

    process.env.PUBLIC_TEST_MODE = 'true'
    expect(getSessionFromCookies(forgedJar)).toMatchObject({
      uid: 'TestUser',
      email: 't@example.com',
      name: 'TestUser',
    })
  })

  it('clears all session, display, and legacy cookies on logout', () => {
    const jar = makeCookieJar({
      site_session: 'abc',
      site_user: 'u1',
      site_username: 'Emilio',
      site_auth: '1',
      site_email: 'e@example.com',
    })

    clearSessionCookies(jar)

    expect(jar.store.size).toBe(0)
    expect(jar.deleted.map((d) => d.name).sort()).toEqual([
      'site_auth',
      'site_email',
      'site_session',
      'site_user',
      'site_username',
    ])
    for (const entry of jar.deleted) {
      expect(entry.options).toEqual({ path: '/' })
    }
  })
})
