import type { GoogleGenAI } from '@google/genai'
import { LIMIT_USD } from '$lib/amount-check/reading-cost'
import type { PhotoReading, ReadResult } from '$lib/amount-check/types'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import type { SavedRecipe } from './evidence'
import { checkRecipe } from './find'
import { openPhoto, pagePhotos } from './photos'
import { compareReading, foodHint, mostItCanCost, readPages } from './read-photos'

/** What was read, what it cost and what is being read, one document for each family. Nothing else is written. */
const READINGS = 'amount_readings'
const MAX_WRITE_TRIES = 12
/** Longer than a reading can take. A phone that was closed halfway leaves its share behind. */
const STALE_MS = 150_000

interface Store {
  spentUsd: number
  readings: Record<string, PhotoReading>
  /** Recipes being read right now. */
  busy: Record<string, string>
}

export async function loadReadings(db: FirebaseRestService, familyId: string) {
  const found = await db.getDocumentWithVersion<{ json?: string }>(READINGS, familyId)
  const store: Store = { spentUsd: 0, readings: {}, busy: {}, ...JSON.parse(found?.data.json ?? '{}') }
  return { store, version: found?.updateTime ?? null }
}

/** Changes it as it is now: three recipes are read at the same time, maybe from two phones. */
async function change<T>(db: FirebaseRestService, familyId: string, work: (store: Store) => T): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const { store, version } = await loadReadings(db, familyId)
    const result = work(store)
    try {
      await db.updateDocumentIfUnchanged(READINGS, familyId, { json: JSON.stringify(store) }, version)
      return result
    } catch (err) {
      if (!(err instanceof FirestoreVersionConflictError) || attempt >= MAX_WRITE_TRIES) throw err
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 120))
    }
  }
}

/** Has the photos of one recipe read for the amounts that were asked for. Never changes the recipe. */
export async function readRecipePhotos(
  { db, familyId, now = () => new Date() }: { db: FirebaseRestService; familyId: string; now?: () => Date },
  { data: recipe, updateTime }: { data: SavedRecipe; updateTime: string },
  keys: readonly string[],
  opts: { apiKey: string; bucketName: string; createGemini?: (apiKey: string) => Promise<GoogleGenAI> },
): Promise<ReadResult> {
  const { view, suspects } = checkRecipe(recipe, updateTime)
  const { store } = await loadReadings(db, familyId)
  const isPaidFor = (key: string) => key in store.readings
  const wanted = keys.flatMap((key) => {
    const suspect = suspects.get(key)
    return suspect && !isPaidFor(key) ? [{ key, suspect }] : []
  })
  const known = Object.fromEntries(keys.filter(isPaidFor).map((key) => [key, store.readings[key]]))
  if (wanted.length === 0) {
    const isAllKnown = keys.every(isPaidFor)
    return { status: isAllKnown ? 'read' : 'changed', readings: known, spentUsd: store.spentUsd }
  }

  const failed = (spentUsd: number): ReadResult => ({ status: 'failed', readings: known, spentUsd })
  const photos = pagePhotos(recipe)
  const opened = await Promise.all(photos.map((photo) => openPhoto(db, opts.bucketName, photo).catch(() => null)))
  const pages = opened.filter((photo) => photo !== null)
  // Half a recipe would look like a list without the ingredient.
  if (pages.length === 0 || pages.length < photos.length) return failed(store.spentUsd)

  const reserved = mostItCanCost(pages.length)
  const claim = await change(db, familyId, (current) => {
    // Another phone was faster.
    if (wanted.every(({ key }) => key in current.readings)) return current.readings
    const isBusy = now().getTime() - Date.parse(current.busy[recipe.id] ?? '') < STALE_MS
    if (isBusy) return 'busy' as const
    if (current.spentUsd + reserved > LIMIT_USD) return 'limit' as const
    current.spentUsd += reserved
    current.busy[recipe.id] = now().toISOString()
    return 'mine' as const
  })
  if (claim === 'busy') return { status: 'busy', readings: known, spentUsd: store.spentUsd }
  if (claim === 'limit') return { status: 'limit', readings: known, spentUsd: store.spentUsd }

  if (claim !== 'mine') {
    const readings = Object.fromEntries(keys.filter((key) => claim[key]).map((key) => [key, claim[key]]))
    return { status: 'read', readings, spentUsd: store.spentUsd }
  }

  let cost = 0
  let readings: Record<string, PhotoReading> | null = null
  let isBillKnown = true
  try {
    const read = await readPages(pages, view.title, wanted.map(({ suspect }) => foodHint(suspect)), {
      apiKey: opts.apiKey,
      createGemini: opts.createGemini,
      onCost: (usd) => (cost += usd),
    })
    const rows = recipe.ingredients ?? []
    readings = Object.fromEntries(
      wanted.map(({ key, suspect }, index) => [
        key,
        compareReading(suspect, { list: read.list, found: read.found[index] }, rows),
      ]),
    )
  } catch (err) {
    console.error('[amounts] Could not read the photos:', err)
    // Google doesn't charge for an error it sends back. A call that never came back may still be billed.
    isBillKnown = Boolean(err && typeof err === 'object' && 'status' in err) || err instanceof SyntaxError
  }
  const spentUsd = await change(db, familyId, (current) => {
    delete current.busy[recipe.id]
    if (isBillKnown) current.spentUsd = Math.max(0, current.spentUsd + cost - reserved)
    Object.assign(current.readings, readings ?? {})
    return current.spentUsd
  })
  return readings ? { status: 'read', readings: { ...known, ...readings }, spentUsd } : failed(spentUsd)
}
