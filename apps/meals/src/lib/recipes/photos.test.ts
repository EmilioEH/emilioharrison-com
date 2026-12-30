import { describe, expect, it } from 'vitest'
import { createPhotoStore, PHOTO_RETRY_MS } from './photos.svelte'

const THUMB = '/protected/recipes/api/uploads/soup-thumb.jpg'
const FULL = '/protected/recipes/api/uploads/soup.jpg'

describe('createPhotoStore', () => {
  it('uses the small photo first, then the full one, then none', () => {
    const photos = createPhotoStore()
    expect(photos.pick(THUMB, FULL)).toBe(THUMB)
    photos.markFailed(THUMB)
    expect(photos.pick(THUMB, FULL)).toBe(FULL)
    photos.markFailed(FULL)
    expect(photos.pick(THUMB, FULL)).toBeNull()
  })

  it('skips missing and unsafe addresses', () => {
    const photos = createPhotoStore()
    expect(photos.pick(undefined, null, '', 'javascript:alert(1)', FULL)).toBe(FULL)
    expect(photos.pick(undefined)).toBeNull()
  })

  it('keeps only the photos that still work, in order', () => {
    const photos = createPhotoStore()
    photos.markFailed('b')
    expect(photos.working(['a', 'b', 'c'])).toEqual(['a', 'c'])
  })

  it('tries again after a rest, not on every return to the app', () => {
    let now = 1_000
    const photos = createPhotoStore(() => now)
    photos.markFailed(FULL)
    now += PHOTO_RETRY_MS - 1
    photos.retryIfRested()
    expect(photos.pick(FULL)).toBeNull()
    now += 1
    photos.retryIfRested()
    expect(photos.pick(FULL)).toBe(FULL)
  })

  it('tries everything again when the signal comes back', () => {
    const photos = createPhotoStore()
    photos.markFailed(FULL)
    photos.retryAll()
    expect(photos.pick(FULL)).toBe(FULL)
  })
})
