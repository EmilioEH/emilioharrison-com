import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getEmailList, getEnv } from '$lib/server/env'
import { getFirebaseDb } from '$lib/server/firebase-rest'
import {
  getUserStatus,
  processPendingInvites,
  upsertUser,
  verifyFirebaseToken,
} from '$lib/server/auth-login'
import {
  createSessionToken,
  getSessionSecret,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from '$lib/server/session'

function getAccessDeniedMessage(status: string): string {
  if (status === 'pending') return 'Your access request is pending approval.'
  if (status === 'rejected') return 'Your access request has been denied.'
  return 'You do not have access to this application.'
}

export const POST: RequestHandler = async ({ request, cookies, platform, url }) => {
  try {
    const body = (await request.json().catch(() => null)) as { idToken?: unknown } | null
    const idToken = typeof body?.idToken === 'string' ? body.idToken : ''
    if (!idToken) {
      return json({ error: 'Missing ID token' }, { status: 400 })
    }

    const apiKey = getEnv(platform, 'PUBLIC_FIREBASE_API_KEY')
    if (!apiKey) {
      throw new Error('Missing PUBLIC_FIREBASE_API_KEY')
    }

    let verified
    try {
      verified = await verifyFirebaseToken(idToken, apiKey)
    } catch (err) {
      const details = err instanceof Error ? err.message : String(err)
      return json({ error: 'Invalid token', details }, { status: 401 })
    }

    const db = getFirebaseDb(platform)
    const { localId: userId, email, displayName } = verified
    const name = displayName || email || 'Chef'

    const allowedEmails = getEmailList(platform, 'ALLOWED_EMAILS')
    const isWhitelisted = Boolean(
      allowedEmails.length > 0 && email && allowedEmails.includes(email.toLowerCase()),
    )

    let status = await getUserStatus(db, userId)
    let isAllowed = false

    if (isWhitelisted) {
      isAllowed = true
      status = 'approved'
    } else if (status === 'approved') {
      isAllowed = true
    }

    let familyIdToJoin: string | null = null
    if (!isAllowed && email) {
      familyIdToJoin = await processPendingInvites(db, email, userId)
      if (familyIdToJoin) {
        isAllowed = true
        status = 'approved'
      }
    }

    if (!isAllowed) {
      return json(
        {
          error: 'Unauthorized',
          details: getAccessDeniedMessage(status),
          code: status === 'pending' ? 'auth/pending' : 'auth/denied',
        },
        { status: 403 },
      )
    }

    const { familyId } = await upsertUser(
      db,
      userId,
      email,
      name,
      status as 'approved' | 'pending' | 'rejected',
      familyIdToJoin,
    )

    const secret = getSessionSecret(platform)
    if (!secret) {
      throw new Error(
        'Cannot issue a session: neither SESSION_SECRET nor FIREBASE_SERVICE_ACCOUNT is configured',
      )
    }

    const cookieOptions = {
      path: '/',
      secure: url.protocol === 'https:',
      maxAge: SESSION_MAX_AGE_SECONDS,
      sameSite: 'lax' as const,
    }

    cookies.set(SESSION_COOKIE_NAME, createSessionToken(secret, { uid: userId, email, name }), {
      ...cookieOptions,
      httpOnly: true,
    })
    cookies.set('site_user', userId, { ...cookieOptions, httpOnly: false })
    cookies.set('site_username', name, { ...cookieOptions, httpOnly: false })

    return json({
      user: {
        uid: userId,
        ...(email ? { email } : {}),
        name,
        familyId,
      },
    })
  } catch (err) {
    console.error('Login error:', err)
    return json(
      {
        error: 'Internal Server Error',
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    )
  }
}
