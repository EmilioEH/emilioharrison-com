import React from 'react'

/**
 * Recovering from a deploy while the app is open.
 *
 * Code-split screens are fetched by hashed filename the first time they're opened. After a new
 * version deploys, the open app still asks for the *old* hashes, which no longer exist — so the
 * first tap on a screen it hadn't loaded yet failed, and the Retry button could never succeed
 * because `React.lazy` remembers a failed import for the life of the page. The only thing that
 * fixes it is loading the new version, so that is what happens: one automatic reload.
 */

const RELOAD_KEY = 'chunk-reload-at'
/** A second failure this soon after reloading is not a stale deploy; stop and show the error. */
const RELOAD_WINDOW_MS = 30_000

/** Chrome, Safari and Firefox each word a failed dynamic import differently. */
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? '')
  return /dynamically imported module|importing a module script failed|unable to preload css|loading (css )?chunk [\w-]+ failed/i.test(
    message,
  )
}

/**
 * Reload once to pick up the new version. Returns false — and does nothing — if we already
 * reloaded for this reason moments ago, so a genuinely broken build can't loop.
 */
export function reloadForNewVersion(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0)
    if (Date.now() - last < RELOAD_WINDOW_MS) return false
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()))
  } catch {
    // Storage unavailable (private mode quirks) — still worth one reload.
  }
  window.location.reload()
  return true
}

/** `React.lazy`, but a stale-deploy chunk failure reloads the app instead of breaking the screen. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- same constraint as React.lazy
export function lazyWithReload<T extends React.ComponentType<any>>(
  factory: () => Promise<{ default: T }>,
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    try {
      return await factory()
    } catch (error) {
      if (isChunkLoadError(error) && reloadForNewVersion()) {
        // The page is going away; keep Suspense showing its fallback until it does.
        return new Promise<{ default: T }>(() => {})
      }
      throw error
    }
  })
}

// Vite reports a failed preload of a split chunk's dependencies with this event.
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', (event) => {
    if (reloadForNewVersion()) event.preventDefault()
  })
}
