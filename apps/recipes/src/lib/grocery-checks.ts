/**
 * A change to the ticked-off rows of one week's grocery list.
 *
 * `set` ticks or unticks the given keys; `clear` unticks everything. Expressed as a change rather
 * than a whole new list so two phones ticking different items at the same moment don't overwrite
 * each other's ticks with their own stale copy.
 */
export type GroceryCheckChange =
  | { action: 'set'; keys: string[]; checked: boolean }
  | { action: 'clear' }

const MAX_KEYS = 500
const MAX_KEY_LENGTH = 200

export function applyCheckChange(
  current: readonly string[] | undefined,
  change: GroceryCheckChange,
): string[] {
  if (change.action === 'clear') return []
  const next = new Set(current ?? [])
  for (const key of change.keys) {
    if (change.checked) next.add(key)
    else next.delete(key)
  }
  return [...next].slice(0, MAX_KEYS)
}

/** Validates a request body; returns null when it isn't a usable change. */
export function parseCheckChange(body: unknown): GroceryCheckChange | null {
  if (!body || typeof body !== 'object') return null
  const b = body as Record<string, unknown>
  if (b.action === 'clear') return { action: 'clear' }
  if (b.action !== 'set' || typeof b.checked !== 'boolean' || !Array.isArray(b.keys)) return null
  const keys = b.keys.filter(
    (k): k is string => typeof k === 'string' && k.length > 0 && k.length <= MAX_KEY_LENGTH,
  )
  if (keys.length === 0 || keys.length > MAX_KEYS) return null
  return { action: 'set', keys, checked: b.checked }
}
