import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { getFirebaseDb, getStorageBucketName } from '$lib/server/firebase-rest'
import { sniffImageType } from '$lib/server/image-sniff'

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024 // 10 MB
const MAX_THUMB_BYTES = 2 * 1024 * 1024 // 2 MB

export const POST: RequestHandler = async ({ request, locals, platform }) => {
  const session = locals.session
  if (!session) {
    return json({ error: 'Unauthorized' }, { status: 401 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return json({ error: 'Expected multipart form data' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!file || !(file instanceof File)) {
    return json({ error: 'No file provided' }, { status: 400 })
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    return json({ error: 'File too large (max 10 MB)' }, { status: 413 })
  }

  const buffer = await file.arrayBuffer()
  const sniffed = sniffImageType(new Uint8Array(buffer.slice(0, 16)))
  if (!sniffed) {
    return json({ error: 'Unsupported file type (images only)' }, { status: 415 })
  }

  const baseId = `${session.uid}-${Date.now()}-${crypto.randomUUID()}`
  const key = `${baseId}.${sniffed.ext}`

  let thumbBuffer: ArrayBuffer | null = null
  let thumbKey: string | null = null
  let thumbMime: string | null = null

  const thumb = formData.get('thumb')
  if (thumb && thumb instanceof File && thumb.size > 0) {
    if (thumb.size > MAX_THUMB_BYTES) {
      return json({ error: 'Thumbnail too large (max 2 MB)' }, { status: 413 })
    }
    const candidateBuffer = await thumb.arrayBuffer()
    const thumbSniffed = sniffImageType(new Uint8Array(candidateBuffer.slice(0, 16)))
    if (!thumbSniffed) {
      return json({ error: 'Unsupported thumbnail type (images only)' }, { status: 415 })
    }
    thumbBuffer = candidateBuffer
    thumbKey = `${baseId}-thumb.${thumbSniffed.ext}`
    thumbMime = thumbSniffed.mime
  }

  try {
    const db = getFirebaseDb(platform)
    const bucketName = getStorageBucketName(db.projectId, platform)

    await db.uploadFile(bucketName, key, buffer, sniffed.mime)

    let thumbUrl: string | undefined
    if (thumbBuffer && thumbKey && thumbMime) {
      await db.uploadFile(bucketName, thumbKey, thumbBuffer, thumbMime)
      thumbUrl = `/protected/meals/api/uploads/${thumbKey}`
    }

    return json({
      key,
      url: `/protected/meals/api/uploads/${key}`,
      ...(thumbUrl ? { thumbUrl } : {}),
    })
  } catch (err) {
    console.error('Upload error:', err)
    return json(
      { error: err instanceof Error ? err.message : 'Upload failed' },
      { status: 500 },
    )
  }
}
