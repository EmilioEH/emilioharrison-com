import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { applyCheckChange, type GroceryCheckChange } from '../grocery-checks'

function baseUrl(): string {
  const base = import.meta.env.BASE_URL
  return base.endsWith('/') ? base : `${base}/`
}

interface PendingChange {
  id: number
  change: GroceryCheckChange
  /** The server accepted it; drop it once the next snapshot has arrived. */
  confirmed: boolean
}

/**
 * The rows ticked off on this week's list, shared between phones.
 *
 * `stored` is what the Firestore subscription last reported. A tap shows at once (an optimistic
 * change held locally) and is sent to the server; once a snapshot taken after the server accepted
 * it arrives, the local copy is dropped and the stored value speaks for itself. A failed save
 * rolls the tap back, so the screen never shows a tick the other phone can't see.
 */
export function useGroceryChecks(weekStartDate: string | undefined, stored: string[] | undefined) {
  const [pending, setPending] = useState<PendingChange[]>([])
  const nextId = useRef(0)
  const storedKey = JSON.stringify(stored ?? [])

  // Each new snapshot settles every change the server had already accepted.
  useEffect(() => {
    const settled = setTimeout(() => setPending((p) => p.filter((c) => !c.confirmed)), 0)
    return () => clearTimeout(settled)
  }, [storedKey])

  // A new week is a different list; nothing pending carries over.
  useEffect(() => {
    const reset = setTimeout(() => setPending([]), 0)
    return () => clearTimeout(reset)
  }, [weekStartDate])

  const checked = useMemo(() => {
    let keys: string[] = JSON.parse(storedKey)
    for (const { change } of pending) keys = applyCheckChange(keys, change)
    return new Set(keys)
  }, [storedKey, pending])

  const send = useCallback(
    async (change: GroceryCheckChange) => {
      if (!weekStartDate) return
      const id = nextId.current++
      setPending((p) => [...p, { id, change, confirmed: false }])
      let ok = false
      try {
        const res = await fetch(`${baseUrl()}api/grocery/checks`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ weekStartDate, ...change }),
        })
        ok = res.ok
      } catch {
        ok = false
      }
      setPending((p) =>
        ok
          ? // If a snapshot has arrived since sending, it may already include this change, but
            // it may also predate the write; keep the change until the next one to be safe.
            p.map((c) => (c.id === id ? { ...c, confirmed: true } : c))
          : p.filter((c) => c.id !== id),
      )
    },
    [weekStartDate],
  )

  const setChecked = useCallback(
    (keys: string[], value: boolean) => {
      if (keys.length > 0) void send({ action: 'set', keys, checked: value })
    },
    [send],
  )
  const toggle = useCallback(
    (key: string) => setChecked([key], !checked.has(key)),
    [checked, setChecked],
  )
  const clear = useCallback(() => void send({ action: 'clear' }), [send])

  return { checked, toggle, setChecked, clear }
}
