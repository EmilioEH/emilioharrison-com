import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockGetFirebaseDb, mockGetStorageBucketName } = vi.hoisted(() => ({
  mockGetFirebaseDb: vi.fn(),
  mockGetStorageBucketName: vi.fn(() => 'test-bucket'),
}))

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: mockGetFirebaseDb,
  getStorageBucketName: mockGetStorageBucketName,
}))

import { GET } from './+server'

function makeEvent(overrides: {
  key?: string
  session?: { uid: string; email?: string; name?: string } | null
}) {
  return {
    params: { key: overrides.key ?? 'user-1-photo.jpg' },
    locals: { session: overrides.session ?? null },
    platform: undefined,
  } as unknown as Parameters<typeof GET>[0]
}

describe('GET /api/uploads/[key]', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('returns 401 when unauthenticated without calling Firebase', async () => {
    const res = await GET(makeEvent({ session: null }))
    expect(res.status).toBe(401)
    expect(mockGetFirebaseDb).not.toHaveBeenCalled()
  })

  it('returns 200 with private Cache-Control when authenticated', async () => {
    const bytes = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]).buffer
    mockGetFirebaseDb.mockReturnValue({
      projectId: 'test-proj',
      downloadFile: vi.fn(async () => bytes),
      getFileMetadata: vi.fn(async () => ({ contentType: 'image/jpeg', etag: '"etag-1"' })),
    })

    const res = await GET(
      makeEvent({ session: { uid: 'user-1', email: 'u@example.com', name: 'Chef' } }),
    )

    expect(res.status).toBe(200)
    expect(res.headers.get('Cache-Control')).toBe('private, max-age=31536000')
    expect(res.headers.get('Content-Type')).toBe('image/jpeg')
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff')
    expect(res.headers.get('ETag')).toBe('"etag-1"')
  })
})
