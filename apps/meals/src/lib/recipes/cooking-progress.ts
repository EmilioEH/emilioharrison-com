/**
 * Remembers which ingredients and steps are crossed off, on this phone, for a day. Same rule as
 * Chefboard: leaving the recipe to check something else must not lose your place, and next week's
 * dinner must not start half crossed off.
 */

const STORAGE_KEY = 'our-table-cooking-progress'
const KEEP_MS = 24 * 60 * 60 * 1000

export interface CookingProgress {
  ingredients: string[]
  steps: string[]
}

type Stored = Record<string, CookingProgress & { savedAt: number }>

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry) => typeof entry === 'string') : []
}

function readAll(storage: Storage, now: number): Stored {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(STORAGE_KEY) ?? '{}')
    if (!parsed || typeof parsed !== 'object') return {}
    return Object.fromEntries(
      Object.entries(parsed as Stored).filter(
        ([, entry]) => typeof entry?.savedAt === 'number' && now - entry.savedAt < KEEP_MS,
      ),
    )
  } catch {
    return {}
  }
}

function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

export function loadProgress(
  recipeId: string,
  storage = browserStorage(),
  now = Date.now(),
): CookingProgress {
  const entry = storage ? readAll(storage, now)[recipeId] : undefined
  return { ingredients: strings(entry?.ingredients), steps: strings(entry?.steps) }
}

export function saveProgress(
  recipeId: string,
  progress: CookingProgress,
  storage = browserStorage(),
  now = Date.now(),
): void {
  if (!storage) return
  const all = readAll(storage, now)
  if (progress.ingredients.length === 0 && progress.steps.length === 0) delete all[recipeId]
  else all[recipeId] = { ...progress, savedAt: now }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(all))
  } catch {
    // Storage full or turned off: the marks still work until the page closes.
  }
}
