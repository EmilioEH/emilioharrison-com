import { SvelteSet } from 'svelte/reactivity'
import { sanitizeImageUrl } from './recipe-view-model'

/** How long to leave a photo alone after it failed, before asking for it again. */
export const PHOTO_RETRY_MS = 10 * 60_000

/**
 * Remembers which photo addresses failed to load, so a recipe whose photo can't be shown looks
 * like a recipe with no photo instead of showing the browser's broken-picture mark.
 *
 * Nothing is saved: the photos are tried again after a reload, when the phone gets its signal
 * back, and when someone returns to the app a while later.
 */
export function createPhotoStore(nowFn: () => number = Date.now) {
  const failed = new SvelteSet<string>()
  let lastFailedAt = 0

  return {
    /** The first address that is safe to use and hasn't failed, or null for "no photo". */
    pick(...candidates: (string | null | undefined)[]): string | null {
      for (const candidate of candidates) {
        const url = sanitizeImageUrl(candidate)
        if (url && !failed.has(url)) return url
      }
      return null
    },
    /** The photos that can still be shown, in the same order. */
    working(urls: readonly string[]): string[] {
      return urls.filter((url) => !failed.has(url))
    },
    markFailed(url: string | null | undefined) {
      if (!url) return
      lastFailedAt = nowFn()
      failed.add(url)
    },
    retryAll() {
      failed.clear()
    },
    retryIfRested() {
      if (failed.size > 0 && nowFn() - lastFailedAt >= PHOTO_RETRY_MS) failed.clear()
    },
  }
}

export const photos = createPhotoStore()

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => photos.retryAll())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') photos.retryIfRested()
  })
}
