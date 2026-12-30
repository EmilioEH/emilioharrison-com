import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { isVerdict } from '$lib/recipes/family-verdict'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { saveVerdict } from '$lib/server/save-verdict'

export const POST: RequestHandler = async ({ params, request, locals, platform }) => {
  const session = locals.session
  if (!session) return json({ error: 'Unauthorized' }, { status: 401 })

  const body = (await request.json().catch(() => null)) as { verdict?: unknown } | null
  const verdict = body?.verdict
  if (verdict !== null && !isVerdict(verdict)) {
    return json({ error: 'Pick one of the three answers.' }, { status: 400 })
  }

  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, session.uid, platform)
    if (!familyId) {
      return json({ error: 'User does not belong to a household' }, { status: 403 })
    }

    const result = await saveVerdict({
      db,
      familyId,
      recipeId: params.id,
      user: { uid: session.uid, ...(session.name ? { name: session.name } : {}) },
      verdict,
    })
    return json(result.body, { status: result.status })
  } catch (err) {
    console.error('Recipe verdict endpoint error:', err)
    return json({ error: 'Could not save your answer. Please try again.' }, { status: 500 })
  }
}
