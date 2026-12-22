import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'

export const GET: RequestHandler = async ({ locals, platform }) => {
  const session = locals.session
  if (!session) {
    return json({ error: 'Not authenticated' }, { status: 401 })
  }

  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, session.uid, platform)
    const token = await db.createCustomToken(session.uid, familyId ? { familyId } : undefined)

    return json(
      { token, uid: session.uid, familyId },
      {
        headers: {
          'Cache-Control': 'private, max-age=3300',
        },
      },
    )
  } catch (err) {
    console.error('Failed to create custom token:', err)
    return json(
      {
        error: 'Failed to create token',
        details: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    )
  }
}
