import type { RecipeIndexDoc, RecipeIndexEntry } from '@emilio/culinary'
import { getMealsBackend, type Unsubscribe } from '$lib/firebase/client'

let activeFamilyId = $state<string | null>(null)
let indexDoc = $state.raw<RecipeIndexDoc | null>(null)
let loading = $state<boolean>(false)
let syncing = $state<boolean>(false)
let error = $state<string | null>(null)

const entries = $derived<RecipeIndexEntry[]>(
  Object.values(indexDoc?.recipes ?? {}).sort((a, b) => {
    const timeDiff = (b.updatedAt || '').localeCompare(a.updatedAt || '')
    if (timeDiff !== 0) return timeDiff
    return a.title.localeCompare(b.title)
  }),
)

const entriesById = $derived<Record<string, RecipeIndexEntry>>(indexDoc?.recipes ?? {})
const lastSyncedAt = $derived<string | null>(indexDoc?.lastSyncedAt ?? null)

let unsubIndex: Unsubscribe | null = null
const autoSyncedFamilies = new Set<string>()

function clearListener() {
  unsubIndex?.()
  unsubIndex = null
}

function reset() {
  clearListener()
  activeFamilyId = null
  indexDoc = null
  loading = false
  syncing = false
  error = null
  autoSyncedFamilies.clear()
}

async function syncNow(): Promise<{ count: number; lastSyncedAt: string }> {
  if (!activeFamilyId) {
    throw new Error('Cannot sync library index without an active household.')
  }
  syncing = true
  error = null
  try {
    return await getMealsBackend().syncIndexNow(activeFamilyId)
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to sync recipe index.'
    throw err
  } finally {
    syncing = false
  }
}

function bind(familyId: string | null) {
  if (familyId === activeFamilyId && (familyId === null || unsubIndex !== null)) return
  clearListener()
  activeFamilyId = familyId
  error = null

  if (!familyId) {
    indexDoc = null
    loading = false
    return
  }

  loading = true
  const backend = getMealsBackend()

  unsubIndex = backend.subscribeIndexDoc(
    familyId,
    (doc) => {
      indexDoc = doc
      loading = false

      // Trigger one automatic server-side index build when meta/recipeIndex does not exist yet
      // or when existing entries predate the `protein` field (undefined vs explicit string | null).
      const needsInitialSync = doc === null
      const needsProteinBackfill =
        doc !== null &&
        Object.values(doc.recipes ?? {}).some((entry) => entry.protein === undefined)
      if ((needsInitialSync || needsProteinBackfill) && !autoSyncedFamilies.has(familyId)) {
        autoSyncedFamilies.add(familyId)
        syncNow().catch(() => {
          // Error is surfaced through recipeIndexStore.error.
        })
      }
    },
    (err) => {
      error = err.message
      loading = false
    },
  )
}

async function upsertEntry(entry: RecipeIndexEntry): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot update recipe index without an active household.')
  }
  error = null
  try {
    await getMealsBackend().upsertIndexEntry(activeFamilyId, entry)
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to update recipe index entry.'
    throw err
  }
}

async function removeEntry(id: string): Promise<void> {
  if (!activeFamilyId) {
    throw new Error('Cannot update recipe index without an active household.')
  }
  error = null
  try {
    await getMealsBackend().removeIndexEntry(activeFamilyId, id)
  } catch (err) {
    error = err instanceof Error ? err.message : 'Failed to remove recipe index entry.'
    throw err
  }
}

export const recipeIndexStore = {
  get entries() {
    return entries
  },
  get entriesById() {
    return entriesById
  },
  get lastSyncedAt() {
    return lastSyncedAt
  },
  get loading() {
    return loading
  },
  get syncing() {
    return syncing
  },
  get error() {
    return error
  },
  bind,
  reset,
  syncNow,
  upsertEntry,
  removeEntry,
}
