/**
 * Signed session tokens — matches `apps/recipes/src/lib/session.ts` byte-for-byte
 * so a single `site_session` cookie works seamlessly across `/protected/recipes`
 * and `/protected/meals`.
 *
 * Format: `base64url(JSON payload).hmacSha256Hex(payload)`
 */
import { createHmac, timingSafeEqual } from 'node:crypto'
import { getEnv } from './env'

export const SESSION_COOKIE_NAME = 'site_session'
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30 // 30 days

export interface SessionPayload {
  uid: string
  email?: string
  name?: string
  exp: number
}

export interface ReadableCookies {
  get: (name: string) => string | { name?: string; value: string } | undefined
}

export interface DeletableCookies {
  delete: (name: string, options?: { path?: string }) => void
}

const readCookieValue = (cookies: ReadableCookies, name: string): string | undefined => {
  const raw = cookies.get(name)
  if (typeof raw === 'string') return raw
  return raw?.value
}

const toBase64Url = (input: string): string =>
  Buffer.from(input, 'utf8')
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

const fromBase64Url = (input: string): string => {
  const base64 = input.replace(/-/g, '+').replace(/_/g, '/')
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
  return Buffer.from(padded, 'base64').toString('utf8')
}

export function getSessionSecret(platform?: App.Platform): string | null {
  const explicit = getEnv(platform, 'SESSION_SECRET')
  if (explicit) return explicit

  const serviceAccount = getEnv(platform, 'FIREBASE_SERVICE_ACCOUNT')
  if (serviceAccount) {
    try {
      const parsed = JSON.parse(serviceAccount) as { private_key?: string }
      if (parsed.private_key) return parsed.private_key
    } catch {
      // Malformed service account JSON — fail closed
    }
  }

  return null
}

export function createSessionToken(
  secret: string,
  identity: { uid: string; email?: string; name?: string },
  maxAgeSeconds: number = SESSION_MAX_AGE_SECONDS,
): string {
  const payload: SessionPayload = {
    uid: identity.uid,
    ...(identity.email ? { email: identity.email } : {}),
    ...(identity.name ? { name: identity.name } : {}),
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
  }
  const encoded = toBase64Url(JSON.stringify(payload))
  const signature = createHmac('sha256', secret).update(encoded).digest('hex')
  return `${encoded}.${signature}`
}

export function verifySessionToken(secret: string, token: string): SessionPayload | null {
  const dot = token.lastIndexOf('.')
  if (dot <= 0) return null

  const encoded = token.slice(0, dot)
  const signature = token.slice(dot + 1)
  if (!/^[0-9a-f]+$/i.test(signature) || signature.length % 2 !== 0) return null

  const expected = createHmac('sha256', secret).update(encoded).digest()
  const given = Buffer.from(signature, 'hex')
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null

  try {
    const payload = JSON.parse(fromBase64Url(encoded)) as SessionPayload
    if (!payload || typeof payload.uid !== 'string' || !payload.uid) return null
    if (typeof payload.exp !== 'number' || payload.exp * 1000 < Date.now()) return null
    return payload
  } catch {
    return null
  }
}

export function getSessionFromCookies(
  cookies: ReadableCookies,
  platform?: App.Platform,
): SessionPayload | null {
  const token = readCookieValue(cookies, SESSION_COOKIE_NAME)
  if (token) {
    const secret = getSessionSecret(platform)
    if (secret) {
      const payload = verifySessionToken(secret, token)
      if (payload) return payload
    }
  }

  const isTestMode =
    import.meta.env?.PUBLIC_TEST_MODE === 'true' ||
    getEnv(platform, 'PUBLIC_TEST_MODE') === 'true'
  if (isTestMode) {
    const uid = readCookieValue(cookies, 'site_user')
    if (uid) {
      return {
        uid,
        email: readCookieValue(cookies, 'site_email'),
        name: readCookieValue(cookies, 'site_username') || uid,
        exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
      }
    }
  }

  return null
}

export function clearSessionCookies(cookies: DeletableCookies): void {
  cookies.delete(SESSION_COOKIE_NAME, { path: '/' })
  cookies.delete('site_user', { path: '/' })
  cookies.delete('site_username', { path: '/' })
  cookies.delete('site_auth', { path: '/' })
  cookies.delete('site_email', { path: '/' })
}
