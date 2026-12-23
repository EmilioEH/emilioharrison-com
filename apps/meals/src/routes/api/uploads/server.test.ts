import { beforeEach, describe, expect, it, vi } from 'vitest'

const { mockGetFirebaseDb, mockGetStorageBucketName } = vi.hoisted(() => ({
  mockGetFirebaseDb: vi.fn(),
  mockGetStorageBucketName: vi.fn(() => 'test-bucket'),
}))

vi.mock('$lib/server/firebase-rest', () => ({
  getFirebaseDb: mockGetFirebaseDb,
  getStorageBucketName: mockGetStorageBucketName,
}))

import { POST } from './+server'

describe('POST /api/uploads error sanitization', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('returns generic 500 message without raw upload failure message', async () => {
    mockGetFirebaseDb.mockReturnValue({
      projectId: 'test-proj',
      uploadFile: vi.fn(async () => {
        throw new Error('RAW_GCS_CREDENTIAL_FAILURE')
      }),
    })

    const pngHeader = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44,
      0x52,
    ])
    const formData = new FormData()
    formData.set('file', new File([pngHeader], 'photo.png', { type: 'image/png' }))

    const res = await POST({
      request: new Request('https://example.com/protected/meals/api/uploads', {
        method: 'POST',
        body: formData,
      }),
      locals: { session: { uid: 'u1', email: 'u1@example.com', name: 'Chef' } },
      platform: undefined,
    } as unknown as Parameters<typeof POST>[0])
    const text = await res.text()
    const payload = JSON.parse(text) as Record<string, unknown>

    expect(res.status).toBe(500)
    expect(payload).toEqual({ error: 'Failed to upload image' })
    expect(text).not.toContain('RAW_GCS_CREDENTIAL_FAILURE')
  })
})
