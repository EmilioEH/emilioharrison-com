/**
 * Shared protein / meat vocabulary and matching helpers for `apps/meals` and
 * `packages/culinary`. Mirrors Chefboard's live Firestore `protein` options.
 */
export const PROTEIN_OPTIONS = [
  'Chicken',
  'Beef',
  'Pork',
  'Seafood',
  'Fish',
  'Vegetarian',
  'Vegan',
  'Other',
] as const

export type ProteinOption = (typeof PROTEIN_OPTIONS)[number]

const PROTEIN_ORDER = new Map<string, number>(
  PROTEIN_OPTIONS.map((option, idx) => [option.toLowerCase(), idx]),
)

const MAX_PROTEIN_LENGTH = 100

/**
 * Normalizes a recipe's `protein` field to canonical casing when it matches one of
 * `PROTEIN_OPTIONS`, preserves trimmed custom labels up to 100 chars, and returns `null`
 * for empty or non-string values so Firestore index entries distinguish upgraded records
 * from legacy entries where `protein` is `undefined`.
 */
export function normalizeProtein(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (!trimmed) return null

  const lower = trimmed.toLowerCase()
  const canonicalIdx = PROTEIN_ORDER.get(lower)
  if (canonicalIdx !== undefined) {
    return PROTEIN_OPTIONS[canonicalIdx]
  }

  return trimmed.slice(0, MAX_PROTEIN_LENGTH)
}

/**
 * Matches a recipe's stored protein label against a selected filter option.
 * Missing/blank values never match an active filter.
 */
export function matchesProteinFilter(
  recipeProtein: string | null | undefined,
  selected: string,
): boolean {
  const got = typeof recipeProtein === 'string' ? recipeProtein.trim().toLowerCase() : ''
  const target = selected.trim().toLowerCase()
  if (!got || !target) return false
  return got === target || got.includes(target)
}

/**
 * Deduplicates and orders available protein filter pills with canonical `PROTEIN_OPTIONS`
 * first, followed by any custom household labels alphabetically.
 */
export function sortProteinOptions(values: Iterable<string | null | undefined>): string[] {
  const unique = new Map<string, string>()
  for (const raw of values) {
    const normalized = normalizeProtein(raw)
    if (!normalized) continue
    const key = normalized.toLowerCase()
    if (!unique.has(key)) {
      unique.set(key, normalized)
    }
  }

  return [...unique.values()].sort((a, b) => {
    const rankA = PROTEIN_ORDER.get(a.toLowerCase())
    const rankB = PROTEIN_ORDER.get(b.toLowerCase())
    if (rankA !== undefined && rankB !== undefined) return rankA - rankB
    if (rankA !== undefined) return -1
    if (rankB !== undefined) return 1
    return a.localeCompare(b)
  })
}
