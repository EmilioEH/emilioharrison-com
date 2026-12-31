import type { RequestHandler } from './$types'
import { isId, readInlinePhoto } from '$lib/server/amount-check/run'
import { getFirebaseDb, resolveUserFamilyId } from '$lib/server/firebase-rest'

const refuse = (status: number) => new Response(null, { status })

/** Very old recipes keep the photo of their page inside themselves, not as a file. */
export const GET: RequestHandler = async ({ locals, platform, url }) => {
  if (!locals.session) return refuse(401)
  const id = url.searchParams.get('id')
  if (!isId(id)) return refuse(400)
  try {
    const db = getFirebaseDb(platform)
    const familyId = await resolveUserFamilyId(db, locals.session.uid, platform)
    if (!familyId) return refuse(403)
    const photo = await readInlinePhoto({ db, familyId, uid: locals.session.uid }, id, Number(url.searchParams.get('page')))
    if (!photo) return refuse(404)
    return new Response(photo.bytes as BodyInit, {
      headers: {
        'content-type': photo.mimeType,
        'x-content-type-options': 'nosniff',
        'cache-control': 'private, max-age=3600',
      },
    })
  } catch (err) {
    console.error('Amount photo error:', err)
    return refuse(500)
  }
}
