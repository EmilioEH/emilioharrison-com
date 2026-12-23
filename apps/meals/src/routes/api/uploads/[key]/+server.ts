import type { RequestHandler } from './$types'
import { getFirebaseDb, getStorageBucketName } from '$lib/server/firebase-rest'
import { SAFE_IMAGE_CONTENT_TYPES } from '$lib/server/image-sniff'

const isSafeStorageKey = (key: string): boolean =>
  key.length > 0 &&
  !key.includes('..') &&
  !key.includes('/') &&
  !key.includes('\\') &&
  !key.includes('\0')

export const GET: RequestHandler = async ({ params, locals, platform }) => {
  if (!locals.session) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { key } = params
  if (!key || !isSafeStorageKey(key)) {
    return new Response('Invalid key', { status: 400 })
  }

  try {
    const db = getFirebaseDb(platform)
    const bucketName = getStorageBucketName(db.projectId, platform)

    const file = await db.downloadFile(bucketName, key)
    if (!file) {
      return new Response('Not found', { status: 404 })
    }

    const metadata = await db.getFileMetadata(bucketName, key)
    const storedType = String(metadata?.contentType || 'application/octet-stream')
    const isSafeInline = SAFE_IMAGE_CONTENT_TYPES.has(storedType.toLowerCase())

    const headers: Record<string, string> = {
      'Content-Type': isSafeInline ? storedType : 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=31536000',
    }
    if (metadata?.etag) {
      headers.ETag = String(metadata.etag)
    }
    if (!isSafeInline) {
      headers['Content-Disposition'] = 'attachment'
    }

    return new Response(file, { status: 200, headers })
  } catch (err) {
    console.error('Download error:', err)
    return new Response('Error fetching image', { status: 500 })
  }
}
