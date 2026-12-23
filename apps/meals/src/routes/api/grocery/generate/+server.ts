import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getEnv } from '$lib/server/env'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { generateGroceryForHousehold } from '$lib/server/generate-grocery'

export const POST: RequestHandler = async ({ request, locals, platform }) => {
  const session = locals.session
  if (!session) {
    return json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, session.uid, platform)
    if (!familyId) {
      return json({ error: 'User does not belong to a household' }, { status: 403 })
    }

    const body = (await request.json().catch(() => null)) as {
      weekStartDate?: unknown
      force?: unknown
    } | null
    const weekStartDate =
      typeof body?.weekStartDate === 'string' ? body.weekStartDate.trim() : ''
    const force = body?.force === true
    const geminiApiKey = getEnv(platform, 'GEMINI_API_KEY')

    const result = await generateGroceryForHousehold({
      db,
      familyId,
      weekStartDate,
      geminiApiKey,
      force,
    })

    return json(result.body, { status: result.status })
  } catch (err) {
    console.error('Grocery generate endpoint error:', err)
    return json({ error: 'Failed to organize grocery list' }, { status: 500 })
  }
}
