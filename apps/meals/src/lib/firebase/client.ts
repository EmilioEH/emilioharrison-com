import { initializeApp, getApps, type FirebaseApp } from 'firebase/app'
import { getAuth, GoogleAuthProvider, type Auth } from 'firebase/auth'
import {
  collection,
  deleteField,
  doc,
  FieldPath,
  getDoc,
  getFirestore,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  type Firestore,
} from 'firebase/firestore'
import { usableGroceryItems } from '@emilio/culinary'
import type {
  GroceryItem,
  GroceryListDoc,
  HouseholdDoc,
  PlannedMeal,
  RecipeDoc,
  RecipeIndexDoc,
  RecipeIndexEntry,
  WeeklyPlanDoc,
} from '@emilio/culinary'
import type { Verdict } from '$lib/recipes/family-verdict'
import { createMockBackend } from './test-fixtures'

export type Unsubscribe = () => void

export interface AuthUser {
  uid: string
  email?: string
  name: string
  photoURL?: string
  familyId: string | null
}

export interface HouseholdMember {
  id: string
  email?: string
  displayName: string
  photoURL?: string
  familyId: string | null
  role?: string
  joinedAt?: string
}

export type HouseholdSettingsPatch = Partial<
  Pick<HouseholdDoc, 'name' | 'dietaryExclusions' | 'aisleOrder' | 'pantryStaples'>
>

export interface RecipeDataDoc {
  id?: string
  pinnedNote?: string | null
  updatedAt?: string | null
  [legacyKey: string]: unknown
}

export interface RecipeDataPatch {
  pinnedNote?: string | null
}

export type NullableRecipeFields =
  | 'subtitle'
  | 'description'
  | 'protein'
  | 'servings'
  | 'prepTime'
  | 'cookTime'
  | 'sourceUrl'
  | 'sourceLabel'
  | 'sourceImage'
  | 'finishedImage'
  | 'thumbUrl'
  | 'cookingLayout'

export type RecipeDocPatch = Omit<Partial<RecipeDoc>, NullableRecipeFields> & {
  [K in NullableRecipeFields]?: RecipeDoc[K] | null
}

export interface SaveRecipeOptions {
  isCreate?: boolean
  familyId?: string
  createdBy?: string
}

export interface GroceryPatch {
  set?: Record<string, GroceryItem>
  fields?: Array<{ key: string; fields: Partial<GroceryItem> }>
  remove?: string[]
}

export interface PlanSnapshotMeta {
  /** `false` when "no plan" is only this phone's guess because the server could not be reached. */
  confirmed: boolean
}

export type PlanChange = (current: PlannedMeal[]) => PlannedMeal[] | null

export interface MealsBackend {
  subscribeHousehold(
    familyId: string,
    onNext: (doc: HouseholdDoc | null) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe
  updateHouseholdSettings(familyId: string, patch: HouseholdSettingsPatch): Promise<void>
  subscribeMembers(
    familyId: string,
    onNext: (members: HouseholdMember[]) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe

  getIndexDoc(familyId: string): Promise<RecipeIndexDoc | null>
  subscribeIndexDoc(
    familyId: string,
    onNext: (doc: RecipeIndexDoc | null) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe
  setIndexDoc(familyId: string, doc: RecipeIndexDoc): Promise<void>
  upsertIndexEntry(familyId: string, entry: RecipeIndexEntry): Promise<void>
  removeIndexEntry(familyId: string, recipeId: string): Promise<void>
  syncIndexNow(familyId: string): Promise<{ count: number; lastSyncedAt: string }>

  getRecipeDoc(recipeId: string): Promise<RecipeDoc | null>
  subscribeRecipe(
    recipeId: string,
    onNext: (doc: RecipeDoc | null) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe
  saveRecipeDoc(
    recipeId: string,
    patch: RecipeDocPatch,
    options?: SaveRecipeOptions,
  ): Promise<RecipeDoc>

  getRecipeData(familyId: string, recipeId: string): Promise<RecipeDataDoc | null>
  subscribeRecipeData(
    familyId: string,
    recipeId: string,
    onNext: (doc: RecipeDataDoc | null) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe
  saveRecipeData(familyId: string, recipeId: string, patch: RecipeDataPatch): Promise<void>

  /** Saves the signed-in person's answer to "What did you think?"; `null` takes it back. */
  saveVerdict(familyId: string, recipeId: string, verdict: Verdict | null): Promise<void>

  subscribeWeeklyPlan(
    familyId: string,
    weekId: string,
    onNext: (doc: WeeklyPlanDoc | null, meta?: PlanSnapshotMeta) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe
  /**
   * Applies one change to the week as it stands on the server right now, and returns the meals
   * that are saved afterwards. `change` returns `null` when there is nothing to do. It must never
   * be handed a guess: when the server can't be reached this rejects and saves nothing.
   */
  updateWeeklyPlan(
    familyId: string,
    weekId: string,
    change: PlanChange,
  ): Promise<PlannedMeal[]>

  subscribeGroceryList(
    familyId: string,
    weekId: string,
    onNext: (doc: GroceryListDoc | null) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe
  saveGroceryList(
    familyId: string,
    weekId: string,
    itemsByKey: Record<string, GroceryItem>,
  ): Promise<void>
  applyGroceryPatch(
    familyId: string,
    weekId: string,
    patch: GroceryPatch,
    fallbackDoc?: GroceryListDoc | null,
  ): Promise<void>
}

export const MEALS_BASE = '/protected/meals'

export function mealsApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${MEALS_BASE}${normalized}`
}

const WEEK_ID_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isValidWeekId(value: string): boolean {
  return WEEK_ID_PATTERN.test(value)
}

/** Recursively removes `undefined` keys so Firestore never rejects optional properties. */
export function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (val !== undefined) {
        out[key] = stripUndefined(val)
      }
    }
    return out as T
  }
  return value
}

const ALLOWED_RECIPE_CREATE_KEYS = new Set([
  'id',
  'familyId',
  'createdBy',
  'title',
  'subtitle',
  'description',
  'servings',
  'prepTime',
  'cookTime',
  'equipment',
  'tags',
  'dietary',
  'protein',
  'mealType',
  'dishType',
  'cuisine',
  'difficulty',
  'creationMethod',
  'ingredients',
  'structuredIngredients',
  'ingredientGroups',
  'steps',
  'stepGroups',
  'sourceUrl',
  'sourceLabel',
  'sourceText',
  'sourceImage',
  'finishedImage',
  'images',
  'thumbUrl',
  'normalizationStatus',
  'cookingLayout',
  'createdAt',
  'updatedAt',
])

const ALLOWED_RECIPE_UPDATE_KEYS = new Set([
  'title',
  'subtitle',
  'description',
  'servings',
  'prepTime',
  'cookTime',
  'equipment',
  'tags',
  'dietary',
  'protein',
  'mealType',
  'dishType',
  'cuisine',
  'difficulty',
  'ingredients',
  'structuredIngredients',
  'ingredientGroups',
  'steps',
  'stepGroups',
  'sourceUrl',
  'sourceLabel',
  'sourceText',
  'sourceImage',
  'finishedImage',
  'images',
  'thumbUrl',
  'normalizationStatus',
  'cookingLayout',
  'updatedAt',
])

function pickAllowedKeys(
  source: Record<string, unknown>,
  allowed: ReadonlySet<string>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, val] of Object.entries(source)) {
    if (allowed.has(key) && val !== undefined) {
      out[key] = stripUndefined(val)
    }
  }
  return out
}

function toError(err: unknown): Error {
  return err instanceof Error ? err : new Error(String(err))
}

let runtimeTestModeOverride: boolean | null = null

export function setRuntimeTestMode(enabled: boolean): void {
  runtimeTestModeOverride = enabled
}

export function isTestModeActive(): boolean {
  if (runtimeTestModeOverride !== null) return runtimeTestModeOverride
  return import.meta.env?.PUBLIC_TEST_MODE === 'true'
}

export const isTestMode = import.meta.env?.PUBLIC_TEST_MODE === 'true'

export interface PublicFirebaseConfig {
  apiKey: string
  authDomain?: string
  projectId?: string
  storageBucket?: string
  messagingSenderId?: string
  appId?: string
}

const firebaseConfig: PublicFirebaseConfig = {
  apiKey: import.meta.env.PUBLIC_FIREBASE_API_KEY ?? '',
  authDomain: import.meta.env.PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.PUBLIC_FIREBASE_APP_ID,
}

export let isFirebaseConfigured = Boolean(firebaseConfig.apiKey)

const shouldInitFirebase =
  typeof window !== 'undefined' && !isTestMode && isFirebaseConfigured

export let app: FirebaseApp | null = shouldInitFirebase
  ? getApps()[0] ?? initializeApp(firebaseConfig)
  : null
export let auth: Auth | null = app ? getAuth(app) : null
export let db: Firestore | null = app ? getFirestore(app) : null
export const googleProvider = new GoogleAuthProvider()

/**
 * Allows runtime Cloudflare `platform.env` config passed from `+layout.server.ts`
 * to initialize Firebase on the client when build-time `PUBLIC_FIREBASE_*` was absent.
 */
export function configureFirebase(runtimeConfig?: PublicFirebaseConfig | null): void {
  if (typeof window === 'undefined' || isTestModeActive()) return
  if (app || !runtimeConfig?.apiKey) return
  app = getApps()[0] ?? initializeApp(runtimeConfig)
  auth = getAuth(app)
  db = getFirestore(app)
  isFirebaseConfigured = true
}

function requireDb(): Firestore {
  if (!db) {
    throw new Error('Firebase Firestore is not initialized in this environment')
  }
  return db
}

export const PLAN_NOT_SAVED_MESSAGE =
  "Couldn't save to your meal plan. Check your signal and try again."

const PLAN_UPDATE_TIMEOUT_MS = 12_000
const NO_CONNECTION_CODES = new Set(['unavailable', 'deadline-exceeded', 'cancelled', 'aborted'])

/**
 * Reads the week from the server and saves the change in one step (a Firestore transaction). A
 * phone with an old or empty copy of the week can therefore never replace the real one, and two
 * phones changing the same week at once both keep their changes.
 */
export async function updateWeeklyPlanInFirestore(
  database: Firestore,
  familyId: string,
  weekId: string,
  change: PlanChange,
  timeoutMs = PLAN_UPDATE_TIMEOUT_MS,
): Promise<PlannedMeal[]> {
  if (!isValidWeekId(weekId)) throw new Error(`Invalid week ID: ${weekId}`)
  const ref = doc(database, 'families', familyId, 'weeklyPlans', weekId)
  let gaveUp = false
  let timer: ReturnType<typeof setTimeout> | undefined

  const save = runTransaction(database, async (tx) => {
    const snap = await tx.get(ref)
    if (gaveUp) throw new Error(PLAN_NOT_SAVED_MESSAGE)
    const stored = snap.exists() ? (snap.data() as Partial<WeeklyPlanDoc>).meals : undefined
    const current = Array.isArray(stored) ? stored : []
    const next = change(current)
    if (next === null) return current

    const meals = next.map((meal) =>
      stripUndefined({
        recipeId: meal.recipeId,
        day: meal.day ?? null,
        servingsMultiplier: meal.servingsMultiplier,
        isCooked: meal.isCooked,
        addedAt: meal.addedAt,
      }),
    )
    tx.set(ref, { weekStartDate: weekId, updatedAt: new Date().toISOString(), meals })
    return meals
  })

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      gaveUp = true
      reject(new Error(PLAN_NOT_SAVED_MESSAGE))
    }, timeoutMs)
  })

  try {
    return await Promise.race([save, timeout])
  } catch (err) {
    const code = String((err as { code?: unknown } | null)?.code ?? '')
    if (NO_CONNECTION_CODES.has(code)) {
      throw new Error(PLAN_NOT_SAVED_MESSAGE)
    }
    throw err
  } finally {
    clearTimeout(timer)
    // A save that fails after we stopped waiting has already been reported.
    save.catch(() => {})
  }
}

const firestoreBackend: MealsBackend = {
  subscribeHousehold(familyId, onNext, onError) {
    const ref = doc(requireDb(), 'families', familyId)
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onNext(null)
          return
        }
        onNext({ id: snap.id, ...(snap.data() as Omit<HouseholdDoc, 'id'>) })
      },
      (err) => onError?.(toError(err)),
    )
  },

  async updateHouseholdSettings(familyId, patch) {
    const ref = doc(requireDb(), 'families', familyId)
    const allowedPatch: Record<string, unknown> = {
      lastUpdated: new Date().toISOString(),
    }
    if (patch.name !== undefined) allowedPatch.name = patch.name
    if (patch.dietaryExclusions !== undefined) {
      allowedPatch.dietaryExclusions = [...patch.dietaryExclusions]
    }
    if (patch.aisleOrder !== undefined) allowedPatch.aisleOrder = [...patch.aisleOrder]
    if (patch.pantryStaples !== undefined) allowedPatch.pantryStaples = [...patch.pantryStaples]
    await updateDoc(ref, allowedPatch)
  },

  subscribeMembers(familyId, onNext, onError) {
    const q = query(collection(requireDb(), 'users'), where('familyId', '==', familyId))
    return onSnapshot(
      q,
      (snap) => {
        const list: HouseholdMember[] = snap.docs.map((memberSnap) => {
          const data = memberSnap.data() as Record<string, unknown>
          return {
            id: memberSnap.id,
            email: typeof data.email === 'string' ? data.email : undefined,
            displayName:
              (typeof data.displayName === 'string' && data.displayName) ||
              (typeof data.email === 'string' && data.email) ||
              memberSnap.id,
            photoURL: typeof data.photoURL === 'string' ? data.photoURL : undefined,
            familyId: typeof data.familyId === 'string' ? data.familyId : null,
            role: typeof data.role === 'string' ? data.role : undefined,
            joinedAt: typeof data.joinedAt === 'string' ? data.joinedAt : undefined,
          }
        })
        onNext(list)
      },
      (err) => onError?.(toError(err)),
    )
  },

  async getIndexDoc(familyId) {
    const ref = doc(requireDb(), 'families', familyId, 'meta', 'recipeIndex')
    const snap = await getDoc(ref)
    if (!snap.exists()) return null
    return snap.data() as RecipeIndexDoc
  },

  subscribeIndexDoc(familyId, onNext, onError) {
    const ref = doc(requireDb(), 'families', familyId, 'meta', 'recipeIndex')
    return onSnapshot(
      ref,
      (snap) => onNext(snap.exists() ? (snap.data() as RecipeIndexDoc) : null),
      (err) => onError?.(toError(err)),
    )
  },

  async setIndexDoc(familyId, indexDoc) {
    const ref = doc(requireDb(), 'families', familyId, 'meta', 'recipeIndex')
    await setDoc(ref, {
      lastSyncedAt: indexDoc.lastSyncedAt || new Date().toISOString(),
      recipes: stripUndefined(indexDoc.recipes),
    })
  },

  async upsertIndexEntry(familyId, entry) {
    const ref = doc(requireDb(), 'families', familyId, 'meta', 'recipeIndex')
    const now = new Date().toISOString()
    const cleanEntry = stripUndefined(entry)
    const snap = await getDoc(ref)
    if (!snap.exists()) {
      await setDoc(ref, {
        lastSyncedAt: now,
        recipes: { [entry.id]: cleanEntry },
      })
      return
    }
    await updateDoc(ref, new FieldPath('recipes', entry.id), cleanEntry, 'lastSyncedAt', now)
  },

  async removeIndexEntry(familyId, recipeId) {
    const ref = doc(requireDb(), 'families', familyId, 'meta', 'recipeIndex')
    const snap = await getDoc(ref)
    if (!snap.exists()) return
    await updateDoc(ref, new FieldPath('recipes', recipeId), deleteField(), 'lastSyncedAt', new Date().toISOString())
  },

  async syncIndexNow(_familyId) {
    const res = await fetch(mealsApiUrl('/api/sync-index'), {
      method: 'POST',
      credentials: 'include',
    })
    if (!res.ok) {
      const payload = (await res.json().catch(() => null)) as { error?: string } | null
      throw new Error(payload?.error || `Failed to sync library index (${res.status})`)
    }
    return (await res.json()) as { count: number; lastSyncedAt: string }
  },

  async getRecipeDoc(recipeId) {
    const ref = doc(requireDb(), 'recipes', recipeId)
    const snap = await getDoc(ref)
    if (!snap.exists()) return null
    return { id: snap.id, ...(snap.data() as Omit<RecipeDoc, 'id'>) }
  },

  subscribeRecipe(recipeId, onNext, onError) {
    const ref = doc(requireDb(), 'recipes', recipeId)
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onNext(null)
          return
        }
        onNext({ id: snap.id, ...(snap.data() as Omit<RecipeDoc, 'id'>) })
      },
      (err) => onError?.(toError(err)),
    )
  },

  async saveRecipeDoc(recipeId, patch, options) {
    const ref = doc(requireDb(), 'recipes', recipeId)
    const now = new Date().toISOString()

    if (options?.isCreate) {
      const familyId = options.familyId ?? patch.familyId
      const createdBy = options.createdBy ?? patch.createdBy ?? auth?.currentUser?.uid
      if (!familyId || !createdBy) {
        throw new Error('Creating a recipe requires familyId and createdBy')
      }
      const createPayload = pickAllowedKeys(
        {
          ...patch,
          id: recipeId,
          familyId,
          createdBy,
          title: patch.title?.trim() || 'Untitled Recipe',
          createdAt: patch.createdAt ?? now,
          updatedAt: now,
        },
        ALLOWED_RECIPE_CREATE_KEYS,
      )
      await setDoc(ref, createPayload)
      return createPayload as unknown as RecipeDoc
    }

    const updatePayload = pickAllowedKeys(
      { ...patch, updatedAt: now },
      ALLOWED_RECIPE_UPDATE_KEYS,
    )

    // Respect Firestore sourceText immutability once non-empty.
    if ('sourceText' in updatePayload) {
      const existingSnap = await getDoc(ref)
      const existingSource = existingSnap.exists() ? existingSnap.data()?.sourceText : undefined
      if (typeof existingSource === 'string' && existingSource.length > 0) {
        delete updatePayload.sourceText
      }
    }

    await updateDoc(ref, updatePayload)
    const updatedSnap = await getDoc(ref)
    if (!updatedSnap.exists()) {
      return { id: recipeId, ...patch, updatedAt: now } as RecipeDoc
    }
    return { id: updatedSnap.id, ...(updatedSnap.data() as Omit<RecipeDoc, 'id'>) }
  },

  async getRecipeData(familyId, recipeId) {
    const ref = doc(requireDb(), 'families', familyId, 'recipeData', recipeId)
    const snap = await getDoc(ref)
    if (!snap.exists()) return null
    return { id: snap.id, ...(snap.data() as RecipeDataDoc) }
  },

  subscribeRecipeData(familyId, recipeId, onNext, onError) {
    const ref = doc(requireDb(), 'families', familyId, 'recipeData', recipeId)
    return onSnapshot(
      ref,
      (snap) => {
        if (!snap.exists()) {
          onNext(null)
          return
        }
        onNext({ id: snap.id, ...(snap.data() as RecipeDataDoc) })
      },
      (err) => onError?.(toError(err)),
    )
  },

  async saveRecipeData(familyId, recipeId, patch) {
    const ref = doc(requireDb(), 'families', familyId, 'recipeData', recipeId)
    const now = new Date().toISOString()
    const payload: Record<string, unknown> = { updatedAt: now }
    if (patch.pinnedNote !== undefined) {
      payload.pinnedNote = patch.pinnedNote
    }

    const snap = await getDoc(ref)
    if (!snap.exists()) {
      await setDoc(ref, { id: recipeId, ...payload })
      return
    }
    await updateDoc(ref, payload)
  },

  async saveVerdict(_familyId, recipeId, verdict) {
    const res = await fetch(mealsApiUrl(`/api/recipes/${encodeURIComponent(recipeId)}/verdict`), {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ verdict }),
    })
    if (res.ok) return
    const payload = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(payload?.error || 'Could not save your answer. Please try again.')
  },

  subscribeWeeklyPlan(familyId, weekId, onNext, onError) {
    const ref = doc(requireDb(), 'families', familyId, 'weeklyPlans', weekId)
    // Metadata changes are needed to hear the server confirm that an empty week really is empty.
    return onSnapshot(
      ref,
      { includeMetadataChanges: true },
      (snap) =>
        snap.exists()
          ? onNext(snap.data() as WeeklyPlanDoc, { confirmed: true })
          : onNext(null, { confirmed: !snap.metadata.fromCache }),
      (err) => onError?.(toError(err)),
    )
  },

  async updateWeeklyPlan(familyId, weekId, change) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      throw new Error(PLAN_NOT_SAVED_MESSAGE)
    }
    return updateWeeklyPlanInFirestore(requireDb(), familyId, weekId, change)
  },

  subscribeGroceryList(familyId, weekId, onNext, onError) {
    const ref = doc(requireDb(), 'families', familyId, 'groceryLists', weekId)
    return onSnapshot(
      ref,
      (snap) => onNext(snap.exists() ? (snap.data() as GroceryListDoc) : null),
      (err) => onError?.(toError(err)),
    )
  },

  async saveGroceryList(familyId, weekId, itemsByKey) {
    if (!isValidWeekId(weekId)) throw new Error(`Invalid week ID: ${weekId}`)
    const ref = doc(requireDb(), 'families', familyId, 'groceryLists', weekId)
    await setDoc(ref, {
      weekStartDate: weekId,
      updatedAt: new Date().toISOString(),
      itemsByKey: stripUndefined(itemsByKey),
    })
  },

  async applyGroceryPatch(familyId, weekId, patch, fallbackDoc) {
    if (!isValidWeekId(weekId)) throw new Error(`Invalid week ID: ${weekId}`)
    const ref = doc(requireDb(), 'families', familyId, 'groceryLists', weekId)
    const now = new Date().toISOString()
    const snap = await getDoc(ref)

    if (!snap.exists()) {
      const itemsByKey: Record<string, GroceryItem> = fallbackDoc?.itemsByKey
        ? stripUndefined(structuredClone(fallbackDoc.itemsByKey))
        : {}
      if (patch.set) {
        for (const [key, item] of Object.entries(patch.set)) {
          itemsByKey[key] = stripUndefined(item)
        }
      }
      if (patch.fields) {
        for (const entry of patch.fields) {
          const current = itemsByKey[entry.key]
          if (!current) continue
          const updated: Record<string, unknown> = { ...current }
          for (const [field, val] of Object.entries(entry.fields)) {
            if (val === undefined) delete updated[field]
            else updated[field] = stripUndefined(val)
          }
          itemsByKey[entry.key] = updated as unknown as GroceryItem
        }
      }
      if (patch.remove) {
        for (const key of patch.remove) {
          delete itemsByKey[key]
        }
      }
      await setDoc(ref, {
        weekStartDate: weekId,
        updatedAt: now,
        itemsByKey,
      })
      return
    }

    const existingItemsByKey = (snap.data() as Partial<GroceryListDoc> | undefined)?.itemsByKey
    const updateEntries = buildGroceryUpdateArgs(existingItemsByKey, patch)

    if (updateEntries.length === 0) return
    const args: unknown[] = []
    for (const [fieldPath, value] of updateEntries) {
      args.push(fieldPath, value)
    }
    args.push('weekStartDate', weekId, 'updatedAt', now)

    const [firstField, firstValue, ...rest] = args
    await updateDoc(ref, firstField as FieldPath | string, firstValue, ...rest)
  },
}

/**
 * Builds Firestore `updateDoc` FieldPath/value pairs for a grocery patch while
 * skipping partial field updates for keys that no longer exist in `itemsByKey`
 * (preventing concurrent deletions from leaving behind partial stubs missing
 * required fields like `displayName`).
 */
export function buildGroceryUpdateArgs(
  existingItemsByKey: Record<string, GroceryItem> | undefined,
  patch: GroceryPatch,
): Array<[FieldPath, unknown]> {
  const existing = usableGroceryItems(existingItemsByKey)
  const removedKeys = new Set(patch.remove ?? [])
  const entries: Array<[FieldPath, unknown]> = []

  if (patch.set) {
    for (const [key, item] of Object.entries(patch.set)) {
      if (removedKeys.has(key)) continue
      entries.push([new FieldPath('itemsByKey', key), stripUndefined(item)])
    }
  }
  if (patch.fields) {
    for (const entry of patch.fields) {
      if (removedKeys.has(entry.key)) continue
      const existsInRemote =
        Object.prototype.hasOwnProperty.call(existing, entry.key) && existing[entry.key] != null
      if (!existsInRemote) continue
      for (const [field, val] of Object.entries(entry.fields)) {
        entries.push([
          new FieldPath('itemsByKey', entry.key, field),
          val === undefined ? deleteField() : stripUndefined(val),
        ])
      }
    }
  }
  if (patch.remove) {
    for (const key of patch.remove) {
      entries.push([new FieldPath('itemsByKey', key), deleteField()])
    }
  }

  return entries
}

let cachedMockBackend: MealsBackend | null = null

export function getMealsBackend(): MealsBackend {
  if (isTestModeActive()) {
    if (!cachedMockBackend) {
      cachedMockBackend = createMockBackend()
    }
    return cachedMockBackend
  }
  return firestoreBackend
}
