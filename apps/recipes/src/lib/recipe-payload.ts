import type { Recipe } from './types'

/**
 * The body to PUT when saving an edited recipe.
 *
 * Edit clears a field by setting it to `undefined`, and `JSON.stringify` drops undefined keys, so
 * the server never heard about the change: a removed photo or an emptied cook time came back on
 * the next open. Any field that had a value before and has none now is sent as `null`, which the
 * recipe PUT turns into a field deletion.
 */
export function recipeSavePayload(original: Recipe, updated: Recipe): Record<string, unknown> {
  const payload: Record<string, unknown> = { ...updated }
  for (const [key, before] of Object.entries(original)) {
    if (before === undefined || before === null) continue
    const after = (updated as unknown as Record<string, unknown>)[key]
    if (after === undefined || (typeof after === 'number' && Number.isNaN(after))) {
      payload[key] = null
    }
  }
  return payload
}
