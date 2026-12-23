import type { RequestHandler } from './$types'
import { getFirebaseDb, getStorageBucketName } from '$lib/server/firebase-rest'
import { SAFE_IMAGE_CONTENT_TYPES } from '$lib/server/image-sniff'

const isSafeStorageKey = (key: string): boolean =>
  key.length > 0 &&
  !key.includes('..') &&
  !key.includes('/') &&
  !key.includes('\\') &&
  !key.includes('\0')

const TEST_FIXTURE_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x78, 0x9c, 0x63, 0xb0, 0x4f, 0xf2, 0x02,
  0x00, 0x01, 0xcf, 0x00, 0xec, 0x0c, 0x24, 0x4f, 0x89, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
])

export const GET: RequestHandler = async ({ params, locals, platform }) => {
  if (!locals.session) {
    return new Response('Unauthorized', { status: 401 })
  }

  const { key } = params
  if (!key || !isSafeStorageKey(key)) {
    return new Response('Invalid key', { status: 400 })
  }

  if (import.meta.env?.PUBLIC_TEST_MODE === 'true' && key.startsWith('fixture-')) {
    return new Response(TEST_FIXTURE_PNG, {
      status: 200,
      headers: {
        'Content-Type': 'image/png',
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
      },
    })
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
