import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getEnv } from '$lib/server/env'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'
import { readUploadedPhotos } from '$lib/server/read-photos'

export const POST: RequestHandler = async ({ request, locals, platform }) => {
  const session = locals.session
  if (!session) {
    return json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const familyId = await resolveUserFamilyId(getFirebaseDb(platform), session.uid, platform)
    if (!familyId) {
      return json({ error: 'User does not belong to a household' }, { status: 403 })
    }

    const form = await request.formData().catch(() => null)
    const files = (form?.getAll('photo') ?? []).filter((entry) => entry instanceof File)
    const result = await readUploadedPhotos({
      files,
      geminiApiKey: getEnv(platform, 'GEMINI_API_KEY'),
      signal: request.signal,
    })
    return json(result.body, { status: result.status })
  } catch (err) {
    console.error('Read photos endpoint error:', err)
    return json({ error: "The photos couldn't be read right now. Please try again." }, { status: 500 })
  }
}
