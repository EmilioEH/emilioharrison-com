import { describe, it, expect } from 'vitest'
import { FieldPath, FieldValue, type Firestore } from 'firebase-admin/firestore'
import { recipeContentFingerprint, type CookingLayout } from '@emilio/culinary'
import { createFirestoreStore } from './firestore-store'

function makeLayout(overrides: Partial<CookingLayout> = {}): CookingLayout {
  return {
    activeMinutes: 15,
    totalMinutes: 45,
    servings: 4,
    equipment: ['Dutch oven', 'Wooden spoon'],
    tags: ['Dinner'],
    allergens: ['Dairy'],
    ingredientGroups: [
      {
        label: 'Base',
        items: [{ name: 'onion', amount: '1', quantity: 1, aisle: 'Produce' }],
      },
    ],
    stepPhases: [
      {
        title: 'Cook',
        steps: [
          {
            leadIn: 'Saute onion',
            segments: [{ type: 'text', value: 'Cook until ' }, { type: 'cue', value: 'translucent' }],
          },
        ],
      },
    ],
    ...overrides,
  }
}

interface StoredDoc {
  data: Record<string, unknown>
}

function createFakeFirestore(initial: Record<string, Record<string, unknown>> = {}) {
  const docs = new Map<string, StoredDoc>()
  for (const [path, data] of Object.entries(initial)) {
    docs.set(path, { data: structuredClone(data) })
  }

  const applyFieldUpdates = (
    target: Record<string, unknown>,
    pairs: Array<[string | FieldPath, unknown]>,
  ) => {
    for (const [key, value] of pairs) {
      const segments =
        key instanceof FieldPath
          ? ((key as unknown as { segments?: string[] }).segments ??
            String(key).split('.'))
          : key.split('.')
      let cursor: Record<string, unknown> = target
      for (let i = 0; i < segments.length - 1; i++) {
        const seg = segments[i]
        if (typeof cursor[seg] !== 'object' || cursor[seg] === null) {
          cursor[seg] = {}
        }
        cursor = cursor[seg] as Record<string, unknown>
      }
      const leaf = segments[segments.length - 1]
      if (value === FieldValue.delete()) {
        delete cursor[leaf]
      } else {
        cursor[leaf] = structuredClone(value)
      }
    }
  }

  const makeDocRef = (path: string) => ({
    id: path.split('/').pop()!,
    path,
    async update(fieldOrObj: string | FieldPath | Record<string, unknown>, ...rest: unknown[]) {
      const entry = docs.get(path)
      if (!entry) throw new Error(`Missing doc at ${path}`)
      if (typeof fieldOrObj === 'object' && !(fieldOrObj instanceof FieldPath)) {
        applyFieldUpdates(entry.data, Object.entries(fieldOrObj))
      } else {
        const pairs: Array<[string | FieldPath, unknown]> = [[fieldOrObj, rest[0]]]
        for (let i = 1; i < rest.length; i += 2) {
          pairs.push([rest[i] as string | FieldPath, rest[i + 1]])
        }
        applyFieldUpdates(entry.data, pairs)
      }
    },
  })

  const makeCollection = (prefix: string) => ({
    doc: (id: string) => {
      const path = `${prefix}/${id}`
      return {
        ...makeDocRef(path),
        collection: (sub: string) => makeCollection(`${path}/${sub}`),
      }
    },
    where: (field: string, op: string, value: unknown) => ({
      async get() {
        const matched: Array<{ id: string; ref: ReturnType<typeof makeDocRef>; data: () => Record<string, unknown> }> = []
        for (const [path, stored] of docs.entries()) {
          if (!path.startsWith(`${prefix}/`)) continue
          if (path.slice(prefix.length + 1).includes('/')) continue
          if (op === '==' && stored.data[field] === value) {
            matched.push({
              id: path.split('/').pop()!,
              ref: makeDocRef(path),
              data: () => stored.data,
            })
          }
        }
        return { docs: matched }
      },
    }),
  })

  const txUpdates: Array<{ path: string; fields: Record<string, unknown> | unknown[] }> = []

  const db = {
    collection: (name: string) => makeCollection(name),
    async runTransaction<T>(fn: (tx: unknown) => Promise<T>): Promise<T> {
      const tx = {
        async get(ref: { path: string }) {
          const entry = docs.get(ref.path)
          return {
            exists: Boolean(entry),
            data: () => (entry ? structuredClone(entry.data) : undefined),
          }
        },
        update(
          ref: { path: string },
          fieldOrObj: string | FieldPath | Record<string, unknown>,
          ...rest: unknown[]
        ) {
          const entry = docs.get(ref.path)
          if (!entry) throw new Error(`Missing doc in tx.update at ${ref.path}`)
          if (typeof fieldOrObj === 'object' && !(fieldOrObj instanceof FieldPath)) {
            txUpdates.push({ path: ref.path, fields: fieldOrObj })
            applyFieldUpdates(entry.data, Object.entries(fieldOrObj))
          } else {
            txUpdates.push({ path: ref.path, fields: [fieldOrObj, ...rest] })
            const pairs: Array<[string | FieldPath, unknown]> = [[fieldOrObj, rest[0]]]
            for (let i = 1; i < rest.length; i += 2) {
              pairs.push([rest[i] as string | FieldPath, rest[i + 1]])
            }
            applyFieldUpdates(entry.data, pairs)
          }
        },
      }
      return fn(tx)
    },
  } as unknown as Firestore

  return { db, docs, txUpdates }
}

describe('createFirestoreStore recipe normalization', () => {
  it('claimRecipeNormalization claims pending -> processing, sets normalizationClaimedAt, clears normalizationError', async () => {
    const { db, docs } = createFakeFirestore({
      'recipes/r1': {
        familyId: 'fam1',
        title: 'Soup',
        sourceText: 'Original text',
        ingredients: [{ name: 'onion', amount: '1' }],
        steps: ['Cook it'],
        normalizationStatus: 'pending',
        normalizationError: 'old error',
      },
    })
    const store = createFirestoreStore(db)

    const claimed = await store.claimRecipeNormalization('r1')

    expect(claimed).toMatchObject({
      id: 'r1',
      familyId: 'fam1',
      title: 'Soup',
      sourceText: 'Original text',
    })
    const stored = docs.get('recipes/r1')!.data
    expect(stored.normalizationStatus).toBe('processing')
    expect(typeof stored.normalizationClaimedAt).toBe('string')
    expect(stored).not.toHaveProperty('normalizationError')

    // Second claim attempt sees `processing` and returns null
    await expect(store.claimRecipeNormalization('r1')).resolves.toBeNull()
  })

  it('completeRecipeNormalization writes ONLY cookingLayout + status + backfills + updates existing recipeIndex without touching sourceText/ingredients/steps', async () => {
    const originalIngredients = [{ name: 'onion', amount: '1', original: '1 whole onion' }]
    const originalSteps = ['Saute the onion in a pot.']
    const { db, docs, txUpdates } = createFakeFirestore({
      'recipes/r1': {
        familyId: 'fam1',
        title: '',
        sourceText: 'Raw pasted blog post text',
        ingredients: originalIngredients,
        steps: originalSteps,
        tags: ['Comfort'],
        normalizationStatus: 'processing',
        normalizationClaimedAt: '2026-12-22T17:00:00.000Z',
        normalizationError: 'stale',
      },
      'families/fam1/meta/recipeIndex': {
        lastSyncedAt: '2026-12-20T00:00:00.000Z',
        recipes: {
          other: { id: 'other', title: 'Other Recipe' },
        },
      },
    })
    const store = createFirestoreStore(db)
    const cookingLayout = makeLayout()

    await store.completeRecipeNormalization('r1', {
      familyId: 'fam1',
      cookingLayout,
      suggestedTitle: 'Golden Onion Soup',
    })

    const recipe = docs.get('recipes/r1')!.data
    expect(recipe.normalizationStatus).toBe('complete')
    expect(typeof recipe.normalizedAt).toBe('string')
    expect(recipe).not.toHaveProperty('normalizationClaimedAt')
    expect(recipe).not.toHaveProperty('normalizationError')
    expect(recipe.cookingLayout).toEqual(cookingLayout)
    // Backfilled empty top-level metadata
    expect(recipe.title).toBe('Golden Onion Soup')
    expect(recipe.equipment).toEqual(['Dutch oven', 'Wooden spoon'])
    expect(recipe.prepTime).toBe(15)
    expect(recipe.cookTime).toBe(30)
    // Source fields untouched
    expect(recipe.sourceText).toBe('Raw pasted blog post text')
    expect(recipe.ingredients).toEqual(originalIngredients)
    expect(recipe.steps).toEqual(originalSteps)

    const recipeTxUpdate = txUpdates.find((u) => u.path === 'recipes/r1')!
      .fields as Record<string, unknown>
    expect(recipeTxUpdate).not.toHaveProperty('sourceText')
    expect(recipeTxUpdate).not.toHaveProperty('ingredients')
    expect(recipeTxUpdate).not.toHaveProperty('steps')

    // Existing recipeIndex updated atomically without clobbering other recipes
    const indexDoc = docs.get('families/fam1/meta/recipeIndex')!.data
    const recipesMap = indexDoc.recipes as Record<string, Record<string, unknown>>
    expect(recipesMap.other).toEqual({ id: 'other', title: 'Other Recipe' })
    expect(recipesMap.r1).toMatchObject({
      id: 'r1',
      title: 'Golden Onion Soup',
      activeMinutes: 15,
      totalMinutes: 45,
      hasCookingLayout: true,
      normalizationStatus: 'complete',
    })
  })

  it('completeRecipeNormalization preserves non-empty top-level title/equipment/prepTime/cookTime and does NOT create missing recipeIndex doc', async () => {
    const { db, docs } = createFakeFirestore({
      'recipes/r1': {
        familyId: 'fam1',
        title: 'Mom Recipe',
        equipment: ['Skillet'],
        prepTime: 5,
        cookTime: 20,
        normalizationStatus: 'processing',
        normalizationClaimedAt: '2026-12-22T17:00:00.000Z',
      },
    })
    const store = createFirestoreStore(db)

    await store.completeRecipeNormalization('r1', {
      familyId: 'fam1',
      cookingLayout: makeLayout(),
      suggestedTitle: 'Different AI Title',
    })

    const recipe = docs.get('recipes/r1')!.data
    expect(recipe.title).toBe('Mom Recipe')
    expect(recipe.equipment).toEqual(['Skillet'])
    expect(recipe.prepTime).toBe(5)
    expect(recipe.cookTime).toBe(20)
    expect(docs.has('families/fam1/meta/recipeIndex')).toBe(false)
  })

  it('completeRecipeNormalization keeps the recipe a person edited while the AI was working', async () => {
    const { db, docs } = createFakeFirestore({
      'recipes/r1': {
        familyId: 'fam1',
        title: 'Cookies',
        ingredients: [{ name: 'sugar', amount: '1 cup' }],
        steps: ['Mix.'],
        normalizationStatus: 'pending',
      },
      'families/fam1/meta/recipeIndex': { lastSyncedAt: '2026-12-20T00:00:00.000Z', recipes: {} },
    })
    const store = createFirestoreStore(db)
    const job = await store.claimRecipeNormalization('r1')
    docs.get('recipes/r1')!.data.ingredients = [{ name: 'honey', amount: '1 cup' }]

    await store.completeRecipeNormalization('r1', {
      familyId: 'fam1',
      cookingLayout: makeLayout(),
      contentBefore: recipeContentFingerprint(job!),
    })

    const recipe = docs.get('recipes/r1')!.data
    expect(recipe).not.toHaveProperty('cookingLayout')
    expect(recipe.normalizationStatus).toBe('idle')
    expect(recipe).not.toHaveProperty('normalizationClaimedAt')
    const index = docs.get('families/fam1/meta/recipeIndex')!.data.recipes as Record<
      string,
      Record<string, unknown>
    >
    expect(index.r1).toMatchObject({ ingredientNames: ['honey'], normalizationStatus: 'idle' })
  })

  it('completeRecipeNormalization does not overwrite a doc that is no longer processing (e.g. reaped)', async () => {
    const { db, docs } = createFakeFirestore({
      'recipes/r1': {
        familyId: 'fam1',
        title: 'Reaped Recipe',
        normalizationStatus: 'error',
        normalizationError: 'timed out',
      },
    })
    const store = createFirestoreStore(db)

    await store.completeRecipeNormalization('r1', {
      familyId: 'fam1',
      cookingLayout: makeLayout(),
    })

    const recipe = docs.get('recipes/r1')!.data
    expect(recipe.normalizationStatus).toBe('error')
    expect(recipe).not.toHaveProperty('cookingLayout')
  })

  it('reapStuckNormalizations flips only stale processing docs to error and deletes normalizationClaimedAt', async () => {
    const now = new Date('2026-12-22T17:20:00.000Z').getTime()
    const { db, docs } = createFakeFirestore({
      'recipes/stale': {
        normalizationStatus: 'processing',
        normalizationClaimedAt: '2026-12-22T17:00:00.000Z',
      },
      'recipes/fresh': {
        normalizationStatus: 'processing',
        normalizationClaimedAt: '2026-12-22T17:15:00.000Z',
      },
      'recipes/done': {
        normalizationStatus: 'complete',
      },
    })
    const store = createFirestoreStore(db)

    const count = await store.reapStuckNormalizations(10 * 60_000, now)

    expect(count).toBe(1)
    expect(docs.get('recipes/stale')!.data.normalizationStatus).toBe('error')
    expect(typeof docs.get('recipes/stale')!.data.normalizationError).toBe('string')
    expect(docs.get('recipes/stale')!.data).not.toHaveProperty('normalizationClaimedAt')
    expect(docs.get('recipes/fresh')!.data.normalizationStatus).toBe('processing')
  })

  it('failRecipeNormalization marks processing doc as error and clears normalizationClaimedAt', async () => {
    const { db, docs } = createFakeFirestore({
      'recipes/r1': {
        normalizationStatus: 'processing',
        normalizationClaimedAt: '2026-12-22T17:00:00.000Z',
      },
    })
    const store = createFirestoreStore(db)

    await store.failRecipeNormalization('r1', 'Gemini 500')

    const recipe = docs.get('recipes/r1')!.data
    expect(recipe.normalizationStatus).toBe('error')
    expect(recipe.normalizationError).toBe('Gemini 500')
    expect(recipe).not.toHaveProperty('normalizationClaimedAt')
  })
})
