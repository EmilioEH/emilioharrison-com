/**
 * Keeps the screen on while a recipe is open. Phones drop the request whenever the app goes to the
 * background, so it asks again each time the page comes back. Returns a function that lets go.
 */
export function keepScreenOn(): () => void {
  if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return () => {}

  let lock: WakeLockSentinel | null = null
  let stopped = false
  let asking = false

  const ask = async () => {
    if (stopped || asking || (lock && !lock.released) || document.visibilityState !== 'visible') return
    asking = true
    try {
      const granted = await navigator.wakeLock.request('screen')
      if (stopped) await granted.release()
      else lock = granted
    } catch {
      // Refused, usually because the battery is low. Cooking works the same without it.
    } finally {
      asking = false
    }
  }

  void ask()
  document.addEventListener('visibilitychange', ask)
  return () => {
    stopped = true
    document.removeEventListener('visibilitychange', ask)
    void lock?.release().catch(() => {})
    lock = null
  }
}
