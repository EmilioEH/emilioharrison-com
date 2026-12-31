import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getEnv } from '$lib/server/env'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { normalizeRecipeForHousehold } from '$lib/server/normalize-recipe'
import { removeFormatTest } from '$lib/server/remove-format-test'

export const POST: RequestHandler = async ({ params, request, locals, platform }) => {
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

    const body = (await request.json().catch(() => null)) as { force?: unknown } | null
    const force = body?.force === true
    const geminiApiKey = getEnv(platform, 'GEMINI_API_KEY')

    const result = await normalizeRecipeForHousehold({
      db,
      familyId,
      recipeId: params.id,
      geminiApiKey,
      force,
    })

    if (result.status === 200) platform?.context?.waitUntil(removeFormatTest(db).catch(() => {}))

    return json(result.body, { status: result.status })
  } catch (err) {
    console.error('Recipe normalize endpoint error:', err)
    return json({ error: 'Failed to format recipe' }, { status: 500 })
  }
}
