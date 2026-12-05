import { useEffect } from 'react'

/** The slice of the Screen Wake Lock API this hook uses (not in every TS DOM lib yet). */
interface WakeLockSentinelLike {
  released: boolean
  release: () => Promise<void>
}
interface WakeLockNavigator {
  wakeLock?: { request: (type: 'screen') => Promise<WakeLockSentinelLike> }
}

/**
 * Keeps the screen on while `active` is true.
 *
 * Cooking happens from the recipe page with the phone propped on the counter, and a screen that
 * locks every 30 seconds means a floury finger on the glass to read the next step. Cooking mode
 * used to hold a wake lock; when it was removed nothing replaced it.
 *
 * The browser drops the lock whenever the page is hidden (switching apps, locking the phone), so
 * it is requested again each time the page becomes visible. Unsupported browsers and refused
 * requests are ignored — the page simply behaves as it did before.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') return
    const api = (navigator as Navigator & WakeLockNavigator).wakeLock
    if (!api) return

    let sentinel: WakeLockSentinelLike | null = null
    let disposed = false

    const acquire = async () => {
      if (disposed || document.visibilityState !== 'visible') return
      if (sentinel && !sentinel.released) return
      try {
        const lock = await api.request('screen')
        if (disposed) {
          void lock.release().catch(() => {})
          return
        }
        sentinel = lock
      } catch {
        // Low battery mode, permissions policy, or the page went hidden mid-request.
      }
    }

    const onVisibility = () => {
      if (document.visibilityState === 'visible') void acquire()
    }

    void acquire()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      disposed = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (sentinel && !sentinel.released) void sentinel.release().catch(() => {})
    }
  }, [active])
}
