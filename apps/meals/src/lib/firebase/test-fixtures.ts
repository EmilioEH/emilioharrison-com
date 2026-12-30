import {
  buildRecipeIndexEntry,
  DEFAULT_AISLE_ORDER,
  DEFAULT_PANTRY_STAPLES,
  parseStepMarkup,
  type GroceryItem,
  type GroceryListDoc,
  type HouseholdDoc,
  type PlannedMeal,
  type RecipeDoc,
  type RecipeIndexDoc,
  type RecipeIndexEntry,
  type WeeklyPlanDoc,
} from '@emilio/culinary'
import type {
  GroceryPatch,
  HouseholdMember,
  HouseholdSettingsPatch,
  MealsBackend,
  RecipeDataDoc,
  RecipeDataPatch,
  RecipeDocPatch,
  SaveRecipeOptions,
  Unsubscribe,
} from './client'

export const TEST_FAMILY_ID = 'test-family'

export const TEST_USER: HouseholdMember = {
  id: 'test-user',
  email: 'test@emilioharrison.com',
  displayName: 'Emilio Test',
  photoURL: '',
  familyId: TEST_FAMILY_ID,
  role: 'admin',
  joinedAt: '2026-01-01T00:00:00.000Z',
}

export const TEST_PARTNER: HouseholdMember = {
  id: 'test-partner',
  email: 'partner@emilioharrison.com',
  displayName: 'Lieffort Test',
  photoURL: '',
  familyId: TEST_FAMILY_ID,
  role: 'user',
  joinedAt: '2026-01-02T00:00:00.000Z',
}

export function createInitialTestHousehold(): HouseholdDoc {
  return {
    id: TEST_FAMILY_ID,
    name: 'Lieffort Harrison',
    members: [TEST_USER.id, TEST_PARTNER.id],
    createdBy: TEST_USER.id,
    createdAt: '2026-01-01T00:00:00.000Z',
    lastUpdated: '2026-12-22T00:00:00.000Z',
    dietaryExclusions: [],
    aisleOrder: [...DEFAULT_AISLE_ORDER],
    pantryStaples: [...DEFAULT_PANTRY_STAPLES],
  }
}

export function createInitialTestRecipes(): RecipeDoc[] {
  return [
    ...designSampleRecipes(),
    {
      id: 'recipe-chicken',
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Skillet Lemon Herb Chicken Thighs',
      subtitle: 'Crisp weeknight chicken with softened sweet onion',
      description: 'Dredged chicken thighs seared golden in a cast-iron skillet with sliced yellow onion.',
      protein: 'Chicken',
      images: [
        '/protected/meals/api/uploads/fixture-chicken-1.png',
        '/protected/meals/api/uploads/fixture-chicken-2.png',
      ],
      thumbUrl: '/protected/meals/api/uploads/fixture-chicken-1.png',
      servings: 4,
      prepTime: 20,
      cookTime: 20,
      equipment: ['Skillet', 'Mixing Bowl'],
      tags: ['Weeknight', 'Kid-Friendly'],
      ingredients: [
        {
          id: 'c1',
          name: 'boneless chicken thighs',
          amount: '1 lb',
          quantity: 1,
          unit: 'lb',
          aisle: 'Meat & Seafood',
          original: '1 lb boneless chicken thighs',
        },
        {
          id: 'c2',
          name: 'all-purpose flour',
          amount: '1 cup',
          quantity: 1,
          unit: 'cup',
          aisle: 'Pantry',
          original: '1 cup all-purpose flour',
        },
        {
          id: 'c3',
          name: 'yellow onion',
          amount: '1',
          quantity: 1,
          unit: 'piece',
          prep: 'thinly sliced',
          aisle: 'Produce',
          original: '1 yellow onion, thinly sliced',
        },
        {
          id: 'c4',
          name: 'olive oil',
          amount: '2 tbsp',
          quantity: 2,
          unit: 'tbsp',
          aisle: 'Pantry',
          original: '2 tbsp olive oil',
        },
        {
          id: 'c5',
          name: 'kosher salt',
          amount: '1/2 tsp',
          quantity: 0.5,
          unit: 'tsp',
          aisle: 'Pantry',
          original: '1/2 tsp kosher salt',
        },
      ],
      steps: [
        'Pat 1 lb boneless chicken thighs dry and toss with 1 cup all-purpose flour and 1/2 tsp kosher salt.',
        'Warm 2 tbsp olive oil over medium-high heat and sear the chicken until deep golden brown, about 5 minutes per side.',
        'Add 1 sliced yellow onion and cook until fragrant and translucent, about 4 minutes.',
      ],
      sourceText: [
        'Skillet Lemon Herb Chicken Thighs',
        'Serves 4 | Prep 20 min | Cook 20 min',
        'Ingredients:',
        '- 1 lb boneless chicken thighs',
        '- 1 cup all-purpose flour',
        '- 1 yellow onion, thinly sliced',
        '- 2 tbsp olive oil',
        '- 1/2 tsp kosher salt',
        'Directions:',
        '1. Pat chicken thighs dry and dredge in flour and kosher salt.',
        '2. Sear in olive oil until deep golden brown, about 5 minutes per side.',
        '3. Cook sliced yellow onion until fragrant and translucent.',
      ].join('\n'),
      normalizationStatus: 'complete',
      normalizedAt: '2026-12-20T12:00:00.000Z',
      createdAt: '2026-12-10T12:00:00.000Z',
      updatedAt: '2026-12-20T12:00:00.000Z',
      cookingLayout: {
        activeMinutes: 20,
        totalMinutes: 40,
        servings: 4,
        equipment: ['Skillet', 'Mixing Bowl'],
        tags: ['Weeknight', 'Kid-Friendly'],
        allergens: ['gluten'],
        ingredientGroups: [
          {
            label: 'For the Chicken',
            items: [
              {
                name: 'boneless chicken thighs',
                amount: '1 lb',
                quantity: 1,
                unit: 'lb',
                aisle: 'Meat & Seafood',
              },
              {
                name: 'all-purpose flour',
                amount: '1 cup',
                quantity: 1,
                unit: 'cup',
                aisle: 'Pantry',
              },
              {
                name: 'yellow onion',
                amount: '1',
                quantity: 1,
                unit: 'piece',
                prep: 'thinly sliced',
                aisle: 'Produce',
              },
              {
                name: 'olive oil',
                amount: '2 tbsp',
                quantity: 2,
                unit: 'tbsp',
                aisle: 'Pantry',
              },
              {
                name: 'kosher salt',
                amount: '1/2 tsp',
                quantity: 0.5,
                unit: 'tsp',
                aisle: 'Pantry',
              },
            ],
          },
        ],
        stepPhases: [
          {
            title: 'Prepare & Dredge',
            steps: [
              {
                leadIn: 'Coat the chicken',
                segments: parseStepMarkup(
                  'Pat {{1 lb}} boneless chicken thighs dry and toss with {{1 cup}} all-purpose flour and {{1/2 tsp}} kosher salt.',
                ),
                techniqueNote: 'Drying the thighs first keeps the crust crisp instead of steaming.',
              },
            ],
          },
          {
            title: 'Sear & Finish',
            steps: [
              {
                leadIn: 'Sear until golden',
                segments: parseStepMarkup(
                  'Warm {{2 tbsp}} olive oil over medium-high heat and sear the chicken until *deep golden brown*, about 5 minutes per side.',
                ),
                techniqueNote: 'Avoid crowding the skillet so the exterior browns evenly.',
              },
              {
                leadIn: 'Soften the onion',
                segments: parseStepMarkup(
                  'Add {{1}} yellow onion and cook until *fragrant and translucent*, about 4 minutes.',
                ),
              },
            ],
          },
        ],
      },
    },
    {
      id: 'recipe-pasta',
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_PARTNER.id,
      title: 'Garlicky Chicken & Cilantro Pasta',
      subtitle: 'Bright weeknight skillet pasta with fresh herbs',
      description: 'Quick pasta tossed with browned chicken thighs, diced onion, olive oil, and cilantro.',
      protein: 'Chicken',
      servings: 4,
      prepTime: 25,
      cookTime: 10,
      equipment: ['Dutch Oven', 'Skillet'],
      tags: ['Weeknight'],
      ingredients: [
        {
          id: 'p1',
          name: 'boneless chicken thighs',
          amount: '1 lb',
          quantity: 1,
          unit: 'lb',
          aisle: 'Meat & Seafood',
          original: '1 lb boneless chicken thighs',
        },
        {
          id: 'p2',
          name: 'yellow onion',
          amount: '1/2',
          quantity: 0.5,
          unit: 'piece',
          prep: 'diced',
          aisle: 'Produce',
          original: '1/2 yellow onion, diced',
        },
        {
          id: 'p3',
          name: 'olive oil',
          amount: '1/4 cup',
          quantity: 0.25,
          unit: 'cup',
          aisle: 'Pantry',
          original: '1/4 cup olive oil',
        },
        {
          id: 'p4',
          name: 'fresh cilantro',
          amount: '1 bunch',
          quantity: 1,
          unit: 'bunch',
          aisle: 'Produce',
          original: '1 bunch fresh cilantro',
        },
        {
          id: 'p5',
          name: 'dried pasta',
          amount: '8 oz',
          quantity: 8,
          unit: 'oz',
          aisle: 'Pantry',
          original: '8 oz dried pasta',
        },
      ],
      steps: [
        'Boil 8 oz dried pasta in salted water until al dente, reserving half a cup of pasta water.',
        'Warm 1/4 cup olive oil in a skillet, cook 1 lb chicken thighs with 1/2 yellow onion until browned, then fold in pasta and 1 bunch fresh cilantro.',
      ],
      sourceText: [
        'Garlicky Chicken & Cilantro Pasta',
        'Serves 4 | Prep 25 min | Cook 10 min',
        'Ingredients:',
        '- 1 lb boneless chicken thighs',
        '- 1/2 yellow onion, diced',
        '- 1/4 cup olive oil',
        '- 1 bunch fresh cilantro',
        '- 8 oz dried pasta',
        'Directions:',
        '1. Boil dried pasta until al dente.',
        '2. Cook chicken and onion in olive oil, then toss with pasta and fresh cilantro.',
      ].join('\n'),
      normalizationStatus: 'complete',
      normalizedAt: '2026-12-21T12:00:00.000Z',
      createdAt: '2026-12-12T12:00:00.000Z',
      updatedAt: '2026-12-21T12:00:00.000Z',
      cookingLayout: {
        activeMinutes: 25,
        totalMinutes: 35,
        servings: 4,
        equipment: ['Dutch Oven', 'Skillet'],
        tags: ['Weeknight'],
        allergens: ['gluten'],
        ingredientGroups: [
          {
            label: 'Pasta & Skillet',
            items: [
              {
                name: 'boneless chicken thighs',
                amount: '1 lb',
                quantity: 1,
                unit: 'lb',
                aisle: 'Meat & Seafood',
              },
              {
                name: 'yellow onion',
                amount: '1/2',
                quantity: 0.5,
                unit: 'piece',
                prep: 'diced',
                aisle: 'Produce',
              },
              {
                name: 'olive oil',
                amount: '1/4 cup',
                quantity: 0.25,
                unit: 'cup',
                aisle: 'Pantry',
              },
              {
                name: 'fresh cilantro',
                amount: '1 bunch',
                quantity: 1,
                unit: 'bunch',
                aisle: 'Produce',
              },
              {
                name: 'dried pasta',
                amount: '8 oz',
                quantity: 8,
                unit: 'oz',
                aisle: 'Pantry',
              },
            ],
          },
        ],
        stepPhases: [
          {
            title: 'Boil & Toss',
            steps: [
              {
                leadIn: 'Cook the pasta',
                segments: parseStepMarkup(
                  'Boil {{8 oz}} dried pasta in salted water until *al dente*, reserving half a cup of pasta water.',
                ),
              },
              {
                leadIn: 'Brown chicken & aromatics',
                segments: parseStepMarkup(
                  'Warm {{1/4 cup}} olive oil in a skillet, cook {{1 lb}} boneless chicken thighs with {{1/2}} yellow onion until cooked through, then fold in pasta and {{1 bunch}} fresh cilantro.',
                ),
              },
            ],
          },
        ],
      },
    },
    {
      id: 'recipe-legacy',
      familyId: TEST_FAMILY_ID,
      createdBy: TEST_USER.id,
      title: 'Sheet Pan Roasted Sausage & Peppers',
      description: 'An un-normalized legacy recipe ready to read, plan, and shop immediately.',
      protein: 'Pork',
      servings: 4,
      prepTime: 15,
      cookTime: 30,
      equipment: ['Sheet Pan'],
      tags: ['Leftovers'],
      ingredients: [
        {
          id: 'l1',
          name: 'italian sausage',
          amount: '1 lb',
          quantity: 1,
          unit: 'lb',
          aisle: 'Meat & Seafood',
          original: '1 lb italian sausage',
        },
        {
          id: 'l2',
          name: 'bell pepper',
          amount: '2',
          quantity: 2,
          unit: 'piece',
          prep: 'sliced',
          aisle: 'Produce',
          original: '2 bell peppers, sliced',
        },
        {
          id: 'l3',
          name: 'olive oil',
          amount: '2 tbsp',
          quantity: 2,
          unit: 'tbsp',
          aisle: 'Pantry',
          original: '2 tbsp olive oil',
        },
      ],
      structuredIngredients: [
        {
          original: '1 lb italian sausage',
          name: 'italian sausage',
          amount: 1,
          unit: 'lb',
          category: 'Meat & Seafood',
        },
        {
          original: '2 bell peppers, sliced',
          name: 'bell pepper',
          amount: 2,
          unit: 'piece',
          category: 'Produce',
        },
        {
          original: '2 tbsp olive oil',
          name: 'olive oil',
          amount: 2,
          unit: 'tbsp',
          category: 'Pantry',
        },
      ],
      steps: [
        'Preheat the oven to 425°F and line a sheet pan.',
        'Toss sliced bell peppers and Italian sausage with olive oil and roast 25 to 30 minutes until browned.',
      ],
      normalizationStatus: 'idle',
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:00:00.000Z',
    },
  ]
}

function clone<T>(value: T): T {
  return structuredClone(value)
}

function notify<T>(listeners: Set<(val: T) => void>, value: T): void {
  for (const listener of listeners) {
    listener(clone(value))
  }
}

export function createMockBackend(): MealsBackend {
  const households = new Map<string, HouseholdDoc>([[TEST_FAMILY_ID, createInitialTestHousehold()]])
  const membersByFamily = new Map<string, HouseholdMember[]>([
    [TEST_FAMILY_ID, [clone(TEST_USER), clone(TEST_PARTNER)]],
  ])
  const recipes = new Map<string, RecipeDoc>(
    createInitialTestRecipes().map((recipe) => [recipe.id, recipe]),
  )
  const recipeData = new Map<string, RecipeDataDoc>()
  const weeklyPlans = new Map<string, WeeklyPlanDoc>()
  const groceryLists = new Map<string, GroceryListDoc>()

  function buildIndexDoc(familyId: string): RecipeIndexDoc {
    const entries: Record<string, RecipeIndexEntry> = {}
    for (const recipe of recipes.values()) {
      if (recipe.familyId === familyId) {
        entries[recipe.id] = buildRecipeIndexEntry(recipe)
      }
    }
    return {
      lastSyncedAt: new Date().toISOString(),
      recipes: entries,
    }
  }

  const indexDocs = new Map<string, RecipeIndexDoc>([[TEST_FAMILY_ID, buildIndexDoc(TEST_FAMILY_ID)]])

  const householdListeners = new Map<string, Set<(doc: HouseholdDoc | null) => void>>()
  const memberListeners = new Map<string, Set<(members: HouseholdMember[]) => void>>()
  const indexListeners = new Map<string, Set<(doc: RecipeIndexDoc | null) => void>>()
  const recipeListeners = new Map<string, Set<(doc: RecipeDoc | null) => void>>()
  const recipeDataListeners = new Map<string, Set<(doc: RecipeDataDoc | null) => void>>()
  const planListeners = new Map<string, Set<(doc: WeeklyPlanDoc | null) => void>>()
  const groceryListeners = new Map<string, Set<(doc: GroceryListDoc | null) => void>>()

  function addListener<T>(
    map: Map<string, Set<(val: T) => void>>,
    key: string,
    cb: (val: T) => void,
    initial: T,
  ): Unsubscribe {
    let set = map.get(key)
    if (!set) {
      set = new Set()
      map.set(key, set)
    }
    set.add(cb)
    cb(clone(initial))
    return () => {
      set?.delete(cb)
      if (set && set.size === 0) map.delete(key)
    }
  }

  function emit<T>(map: Map<string, Set<(val: T) => void>>, key: string, val: T): void {
    const set = map.get(key)
    if (!set) return
    notify(set, val)
  }

  const compositeKey = (familyId: string, id: string) => `${familyId}::${id}`

  return {
    subscribeHousehold(familyId, onNext) {
      return addListener(householdListeners, familyId, onNext, households.get(familyId) ?? null)
    },

    async updateHouseholdSettings(familyId: string, patch: HouseholdSettingsPatch) {
      const current = households.get(familyId)
      if (!current) throw new Error(`Household ${familyId} not found`)
      const next: HouseholdDoc = {
        ...current,
        ...(patch.name !== undefined ? { name: patch.name } : {}),
        ...(patch.dietaryExclusions !== undefined
          ? { dietaryExclusions: [...patch.dietaryExclusions] }
          : {}),
        ...(patch.aisleOrder !== undefined ? { aisleOrder: [...patch.aisleOrder] } : {}),
        ...(patch.pantryStaples !== undefined ? { pantryStaples: [...patch.pantryStaples] } : {}),
        lastUpdated: new Date().toISOString(),
      }
      households.set(familyId, next)
      emit(householdListeners, familyId, next)
    },

    subscribeMembers(familyId, onNext) {
      return addListener(memberListeners, familyId, onNext, membersByFamily.get(familyId) ?? [])
    },

    async getIndexDoc(familyId) {
      const doc = indexDocs.get(familyId)
      return doc ? clone(doc) : null
    },

    subscribeIndexDoc(familyId, onNext) {
      return addListener(indexListeners, familyId, onNext, indexDocs.get(familyId) ?? null)
    },

    async setIndexDoc(familyId, doc) {
      const next: RecipeIndexDoc = {
        lastSyncedAt: doc.lastSyncedAt || new Date().toISOString(),
        recipes: clone(doc.recipes),
      }
      indexDocs.set(familyId, next)
      emit(indexListeners, familyId, next)
    },

    async upsertIndexEntry(familyId, entry) {
      const current = indexDocs.get(familyId) ?? {
        lastSyncedAt: new Date().toISOString(),
        recipes: {},
      }
      const next: RecipeIndexDoc = {
        lastSyncedAt: new Date().toISOString(),
        recipes: {
          ...current.recipes,
          [entry.id]: clone(entry),
        },
      }
      indexDocs.set(familyId, next)
      emit(indexListeners, familyId, next)
    },

    async removeIndexEntry(familyId, recipeId) {
      const current = indexDocs.get(familyId)
      if (!current) return
      const nextRecipes = { ...current.recipes }
      delete nextRecipes[recipeId]
      const next: RecipeIndexDoc = {
        lastSyncedAt: new Date().toISOString(),
        recipes: nextRecipes,
      }
      indexDocs.set(familyId, next)
      emit(indexListeners, familyId, next)
    },

    async syncIndexNow(familyId) {
      const next = buildIndexDoc(familyId)
      indexDocs.set(familyId, next)
      emit(indexListeners, familyId, next)
      return { count: Object.keys(next.recipes).length, lastSyncedAt: next.lastSyncedAt }
    },

    async getRecipeDoc(recipeId) {
      const doc = recipes.get(recipeId)
      return doc ? clone(doc) : null
    },

    subscribeRecipe(recipeId, onNext) {
      return addListener(recipeListeners, recipeId, onNext, recipes.get(recipeId) ?? null)
    },

    async saveRecipeDoc(recipeId: string, patch: RecipeDocPatch, options?: SaveRecipeOptions) {
      const now = new Date().toISOString()
      const existing = recipes.get(recipeId)
      const isCreate = options?.isCreate ?? !existing

      let next: RecipeDoc
      if (isCreate) {
        next = {
          ...(clone(patch) as Partial<RecipeDoc>),
          id: recipeId,
          familyId: options?.familyId ?? patch.familyId ?? TEST_FAMILY_ID,
          createdBy: options?.createdBy ?? patch.createdBy ?? TEST_USER.id,
          title: patch.title?.trim() || 'Untitled Recipe',
          createdAt: patch.createdAt ?? now,
          updatedAt: now,
        }
      } else {
        if (!existing) throw new Error(`Recipe ${recipeId} not found`)
        const preservedSourceText =
          typeof existing.sourceText === 'string' && existing.sourceText.length > 0
            ? existing.sourceText
            : patch.sourceText
        next = {
          ...clone(existing),
          ...(clone(patch) as Partial<RecipeDoc>),
          id: existing.id,
          familyId: existing.familyId,
          createdBy: existing.createdBy,
          createdAt: existing.createdAt,
          ...(preservedSourceText !== undefined ? { sourceText: preservedSourceText } : {}),
          updatedAt: now,
        }
      }

      recipes.set(recipeId, next)
      emit(recipeListeners, recipeId, next)
      return clone(next)
    },

    async getRecipeData(familyId, recipeId) {
      const doc = recipeData.get(compositeKey(familyId, recipeId))
      return doc ? clone(doc) : null
    },

    subscribeRecipeData(familyId, recipeId, onNext) {
      const key = compositeKey(familyId, recipeId)
      return addListener(recipeDataListeners, key, onNext, recipeData.get(key) ?? null)
    },

    async saveRecipeData(familyId: string, recipeId: string, patch: RecipeDataPatch) {
      const key = compositeKey(familyId, recipeId)
      const existing = recipeData.get(key)
      const now = new Date().toISOString()
      const next: RecipeDataDoc = {
        ...(existing ? clone(existing) : { id: recipeId }),
        ...(patch.pinnedNote !== undefined ? { pinnedNote: patch.pinnedNote } : {}),
        updatedAt: now,
      }
      recipeData.set(key, next)
      emit(recipeDataListeners, key, next)
    },

    subscribeWeeklyPlan(familyId, weekId, onNext) {
      const key = compositeKey(familyId, weekId)
      return addListener(planListeners, key, onNext, weeklyPlans.get(key) ?? null)
    },

    async saveWeeklyPlan(familyId: string, weekId: string, meals: PlannedMeal[]) {
      const key = compositeKey(familyId, weekId)
      const next: WeeklyPlanDoc = {
        weekStartDate: weekId,
        updatedAt: new Date().toISOString(),
        meals: clone(meals),
      }
      weeklyPlans.set(key, next)
      emit(planListeners, key, next)
    },

    subscribeGroceryList(familyId, weekId, onNext) {
      const key = compositeKey(familyId, weekId)
      return addListener(groceryListeners, key, onNext, groceryLists.get(key) ?? null)
    },

    async saveGroceryList(familyId: string, weekId: string, itemsByKey: Record<string, GroceryItem>) {
      const key = compositeKey(familyId, weekId)
      const next: GroceryListDoc = {
        weekStartDate: weekId,
        updatedAt: new Date().toISOString(),
        itemsByKey: clone(itemsByKey),
      }
      groceryLists.set(key, next)
      emit(groceryListeners, key, next)
    },

    async applyGroceryPatch(familyId: string, weekId: string, patch: GroceryPatch, fallbackDoc) {
      const key = compositeKey(familyId, weekId)
      const existingDoc = groceryLists.get(key)
      const baseItems = clone(existingDoc?.itemsByKey ?? fallbackDoc?.itemsByKey ?? {})
      const now = new Date().toISOString()
      let mutated = false

      if (patch.set) {
        for (const [itemKey, item] of Object.entries(patch.set)) {
          baseItems[itemKey] = clone(item)
          mutated = true
        }
      }
      if (patch.fields) {
        for (const entry of patch.fields) {
          const target = baseItems[entry.key]
          if (!target) continue
          const updated: GroceryItem = { ...target }
          for (const [field, val] of Object.entries(entry.fields)) {
            if (val === undefined) {
              delete (updated as unknown as Record<string, unknown>)[field]
            } else {
              ;(updated as unknown as Record<string, unknown>)[field] = clone(val)
            }
          }
          baseItems[entry.key] = updated
          mutated = true
        }
      }
      if (patch.remove) {
        for (const removeKey of patch.remove) {
          delete baseItems[removeKey]
          mutated = true
        }
      }

      if (existingDoc && !mutated) return

      const next: GroceryListDoc = {
        weekStartDate: weekId,
        updatedAt: now,
        itemsByKey: baseItems,
      }
      groceryLists.set(key, next)
      emit(groceryListeners, key, next)
    },
  }
}

/* ---- Temporary sample library for design screenshots only. Never merged. ---- */
function designSampleRecipes(): RecipeDoc[] {
  const now = '2026-12-21T12:00:00.000Z'
  const base = (id: string, title: string, protein: string, active: number, total: number, equipment: string[], tags: string[], photo: boolean) => ({
    id: `s-${id}`, familyId: TEST_FAMILY_ID, createdBy: TEST_USER.id, title, protein,
    ...(photo ? { images: [`/protected/meals/api/uploads/fixture-${id}.png`], thumbUrl: `/protected/meals/api/uploads/fixture-${id}.png` } : {}),
    servings: 4, prepTime: active, cookTime: total - active, equipment, tags,
    ingredients: [
      { id: `${id}1`, name: 'olive oil', amount: '2 tbsp', quantity: 2, unit: 'tbsp', aisle: 'Pantry', original: '2 tbsp olive oil' },
      { id: `${id}2`, name: 'garlic', amount: '3 cloves', quantity: 3, unit: 'clove', aisle: 'Produce', original: '3 cloves garlic' },
    ],
    steps: ['Cook everything until done.'], normalizationStatus: 'complete', normalizedAt: now, createdAt: now, updatedAt: now,
  })
  const ing = (name: string, amount: string, quantity: number, unit: string, aisle: string, prep?: string) => ({ name, amount, quantity, unit, aisle, ...(prep ? { prep } : {}) })
  const veg = [
    ing('yellow onion', '1', 1, 'piece', 'Produce', 'diced'), ing('carrots', '3', 3, 'piece', 'Produce', 'peeled and sliced'),
    ing('celery', '2 stalks', 2, 'stalk', 'Produce', 'sliced'), ing('garlic', '3 cloves', 3, 'clove', 'Produce', 'minced'),
    ing('fresh thyme', '1 tbsp', 1, 'tbsp', 'Produce', 'leaves only'), ing('frozen peas', '1 cup', 1, 'cup', 'Frozen'),
  ]
  const sauce = [
    ing('unsalted butter', '5 tbsp', 5, 'tbsp', 'Dairy'), ing('all-purpose flour', '1/3 cup', 0.3333, 'cup', 'Pantry'),
    ing('chicken broth', '2 cups', 2, 'cup', 'Pantry'), ing('heavy cream', '1/2 cup', 0.5, 'cup', 'Dairy'),
    ing('kosher salt', '1 tsp', 1, 'tsp', 'Pantry'), ing('black pepper', '1/2 tsp', 0.5, 'tsp', 'Pantry'),
  ]
  const top = [ing('cooked chicken', '3 cups', 3, 'cup', 'Meat & Seafood', 'shredded'), ing('puff pastry', '1 sheet', 1, 'sheet', 'Frozen', 'thawed'), ing('egg', '1', 1, 'piece', 'Dairy', 'beaten')]
  const st = (leadIn: string, t: string, techniqueNote?: string) => ({ leadIn, segments: parseStepMarkup(t), ...(techniqueNote ? { techniqueNote } : {}) })
  const pie = {
    ...base('pie', 'Sunday Chicken Pot Pie', 'Chicken', 35, 80, ['Dutch Oven', 'Sheet Pan'], ['Comfort', 'Kid-Friendly'], true),
    subtitle: 'Puff pastry lid, thyme cream sauce', servings: 6,
    ingredients: [...veg, ...sauce, ...top].map((i, n) => ({ id: `pie${n}`, ...i, original: `${i.amount} ${i.name}` })),
    cookingLayout: {
      activeMinutes: 35, totalMinutes: 80, servings: 6, equipment: ['Dutch Oven', 'Sheet Pan'], tags: ['Comfort', 'Kid-Friendly'], allergens: ['gluten', 'dairy', 'egg'],
      ingredientGroups: [{ label: 'Vegetables', items: veg }, { label: 'Cream sauce', items: sauce }, { label: 'Filling & lid', items: top }],
      stepPhases: [
        { title: 'Soften the vegetables', steps: [
          st('Heat the oven', 'Set the oven to 400°F and put a rack in the middle.'),
          st('Start the base', 'Melt {{5 tbsp}} butter in the Dutch oven over medium heat. Add the onion, {{3}} carrots and {{2 stalks}} celery with {{1 tsp}} salt and cook until *soft but not browned*, about 8 minutes.'),
          st('Add garlic and thyme', 'Stir in {{3 cloves}} garlic and {{1 tbsp}} thyme until *fragrant*, about 1 minute.')] },
        { title: 'Make the sauce', steps: [
          st('Cook the flour', 'Sprinkle in {{1/3 cup}} flour and stir until it *smells a little nutty*, about 2 minutes.', 'This takes away the raw flour taste.'),
          st('Add the liquid', 'Pour in {{2 cups}} broth a little at a time, stirring. Add {{1/2 cup}} cream and simmer until it *coats the back of a spoon*, about 5 minutes.'),
          st('Fold it together', 'Stir in {{3 cups}} chicken and {{1 cup}} peas. Taste and add {{1/2 tsp}} pepper.')] },
        { title: 'Top & bake', steps: [
          st('Add the lid', 'Lay {{1 sheet}} puff pastry over the pot, trim the edge and cut four small slits.'),
          st('Bake', 'Brush with the beaten egg, set on the sheet pan and bake until *deep golden and bubbling at the edge*, 30 to 35 minutes.'),
          st('Rest', 'Let it stand 10 minutes so the sauce thickens.')] },
      ],
    },
  }
  return [
    pie,
    base('tacos', 'Smoky Black Bean Tacos', 'Vegetarian', 20, 25, ['Skillet'], ['Weeknight', 'Quick'], true),
    base('salmon', 'Honey Mustard Salmon', 'Fish', 10, 22, ['Sheet Pan'], ['Quick', 'Weeknight'], true),
    base('ragu', 'Slow Beef Ragu with Pappardelle', 'Beef', 30, 210, ['Dutch Oven'], ['Sunday', 'Freezer'], true),
    base('soup', 'Tomato Soup & Grilled Cheese', 'Vegetarian', 20, 40, ['Stock Pot', 'Skillet'], ['Comfort', 'Kid-Friendly'], true),
    base('curry', 'Coconut Chickpea Curry', 'Vegetarian', 15, 35, ['Dutch Oven'], ['Quick', 'Leftovers'], true),
    base('meatballs', 'Turkey Meatballs with Orzo', 'Turkey', 25, 45, ['Skillet', 'Mixing Bowl'], ['Kid-Friendly'], true),
    base('shrimp', 'Garlic Butter Shrimp Rice Bowls', 'Seafood', 20, 30, ['Skillet', 'Rice Cooker'], ['Quick'], true),
    base('chili', "Nana's White Bean Chili", 'Chicken', 20, 60, ['Stock Pot'], ['Freezer', 'Leftovers'], false),
    base('pancakes', 'Saturday Buttermilk Pancakes', 'Vegetarian', 20, 20, ['Griddle', 'Mixing Bowl'], ['Breakfast'], true),
    base('stirfry', 'Pork & Green Bean Stir-Fry', 'Pork', 20, 25, ['Wok'], ['Weeknight'], true),
  ] as unknown as RecipeDoc[]
}
