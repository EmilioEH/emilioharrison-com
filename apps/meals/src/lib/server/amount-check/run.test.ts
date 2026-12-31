import { describe, expect, it, vi } from 'vitest'
import { isLayoutWrittenByPerson, parseStepMarkup, type CookingLayout } from '@emilio/culinary'
import { buildLegacySourceText } from '$lib/recipes/recipe-view-model'
import { FirebaseRestService, FirestoreVersionConflictError } from '../firebase-rest'
import type { SavedRecipe } from './evidence'
import { cleanedUp, madeUpRecipe } from './made-up-recipes'
import { checkRecipes, checkWithWebPage, fixRecipe, isSameData, saveAnswer, undoFix, viewOverview } from './run'

/** A small Firestore: versions, "only if unchanged", and several writes that land together or not at all. */
function store(recipes: SavedRecipe[]) {
  const docs = new Map<string, { data: Record<string, unknown>; version: number }>()
  const write = (path: string, data: Record<string, unknown>) =>
    docs.set(path, { data: JSON.parse(JSON.stringify(data)), version: (docs.get(path)?.version ?? 0) + 1 })
  recipes.forEach((recipe) => write(`recipes/${recipe.id}`, { ...recipe }))
  write('families/fam', { members: ['her', 'him'] })
  const get = (path: string) => {
    const doc = docs.get(path)
    return doc ? { data: { ...structuredClone(doc.data), id: path.split('/').pop() }, updateTime: `v${doc.version}` } : null
  }
  const db = {
    getDocument: async (c: string, id: string) => get(`${c}/${id}`)?.data ?? null,
    getDocumentWithVersion: async (c: string, id: string) => get(`${c}/${id}`),
    getDocumentsWithVersion: async (c: string, ids: string[]) => ids.flatMap((id) => get(`${c}/${id}`) ?? []),
    runQuery: async (c: string, filter: { field: string; op: string; value: unknown }) =>
      [...docs.keys()]
        .filter((path) => path.startsWith(`${c}/`))
        .map((path) => get(path)!.data as Record<string, unknown>)
        .filter((data) =>
          filter.op === 'IN'
            ? (filter.value as unknown[]).includes(data[filter.field])
            : filter.value === null
              ? data[filter.field] === null
              : data[filter.field] === filter.value,
        ),
    // As Firestore does it: a named field without a value is removed, all others stay.
    setDocument: vi.fn(async (
      c: string, id: string, data: { answers: Record<string, unknown> }, _merge: boolean, { fieldPaths }: { fieldPaths: string[] },
    ) => {
      const answers = { ...(get(`${c}/${id}`)?.data as { answers?: Record<string, unknown> } | undefined)?.answers }
      for (const key of fieldPaths.map((path) => path.slice('answers.`'.length, -1))) {
        if (key in data.answers) answers[key] = data.answers[key]
        else delete answers[key]
      }
      write(`${c}/${id}`, { answers })
    }),
    updateDocument: async () => ({}),
    updateDocumentIfUnchanged: async (
      c: string, id: string, data: Record<string, unknown>, version: string | null,
      also: Array<{ collection: string; id: string; data: Record<string, unknown> }> = [],
    ) => {
      const doc = get(`${c}/${id}`)
      if ((doc?.updateTime ?? null) !== version) throw new FirestoreVersionConflictError()
      const next = Object.fromEntries(Object.entries({ ...doc?.data, ...data }).filter(([, value]) => value !== null))
      write(`${c}/${id}`, next)
      also.forEach((other) => write(`${other.collection}/${other.id}`, other.data))
    },
  }
  const context = { db: db as unknown as FirebaseRestService, familyId: 'fam', uid: 'him', now: () => new Date('2026-12-31T03:00:00Z') }
  return { context, docs, write, recipe: (id = 'soup') => get(`recipes/${id}`)!.data as unknown as SavedRecipe }
}

const beefStew = (extra: Partial<SavedRecipe> = {}): SavedRecipe => {
  const recipe = madeUpRecipe({
    lines: ['1 1/2 pounds beef chuck, cubed', '1/2 cup red wine', '1 14-ounce can diced tomatoes', '1 tsp salt'],
    shopping: [[1.5, 'pounds', 'beef chuck'], [0.5, 'cup', 'red wine'], [14, 'ounce', 'diced tomatoes']],
    steps: ['Brown the beef chuck.', 'Add the red wine, tomatoes and salt. Simmer for 2 hours.'],
    extra: { ...extra },
  })
  return { ...recipe, sourceText: buildLegacySourceText(recipe) }
}

const layoutOf = (recipe: SavedRecipe): CookingLayout => ({
  equipment: [], tags: [], allergens: [],
  ingredientGroups: [
    { label: 'Stew', items: [
      { name: 'beef chuck', amount: '½ lb', quantity: 0.5, unit: 'lb', prep: 'cubed', aisle: 'Meat & Seafood' },
      { name: 'red wine', amount: '½ cup', quantity: 0.5, unit: 'cup' },
      { name: 'diced tomatoes', amount: '14 oz', quantity: 14, unit: 'oz', original: '14-ounce can diced tomatoes' },
      { name: 'salt', amount: '1 tsp', quantity: 1, unit: 'tsp' },
    ] },
  ],
  stepPhases: [
    { title: 'Cook', steps: [
      { leadIn: 'Brown the beef', segments: parseStepMarkup('Brown the {{½ lb}} beef chuck until dark.') },
      { leadIn: 'Simmer', segments: parseStepMarkup('Add {{½ cup}} red wine, the tomatoes and salt. Simmer.') },
    ] },
  ],
  ...(recipe.servings ? { servings: recipe.servings } : {}),
})

async function checked(context: Parameters<typeof checkRecipes>[0], id = 'soup') {
  const answer = await checkRecipes(context, [id])
  if (answer.status !== 200) throw new Error('refused')
  return answer.body.recipes[0]
}

describe('looking', () => {
  it('lists this family’s recipes from both apps, and nobody else’s', async () => {
    const { context } = store([
      madeUpRecipe({ extra: { id: 'ours' } }),
      madeUpRecipe({ extra: { id: 'hers', familyId: undefined, createdBy: 'her' } }),
      madeUpRecipe({ extra: { id: 'old', familyId: undefined, createdBy: null as unknown as string } }),
      madeUpRecipe({ extra: { id: 'theirs', familyId: 'other', createdBy: 'stranger' } }),
    ])
    const view = await viewOverview(context)
    expect(view.status === 200 && view.body.recipes.map(({ id }) => id).sort()).toEqual(['hers', 'old', 'ours'])
    const others = await checkRecipes(context, ['theirs'])
    expect(others).toEqual({ status: 200, body: { recipes: [] } })
    expect(await checkRecipes(context, Array.from({ length: 21 }, (_, i) => `r${i}`))).toMatchObject({ status: 400 })
  })

  it('writes nothing to a recipe, and keeps answers from two phones', async () => {
    const { context, recipe, docs } = store([beefStew()])
    const before = recipe()
    await checked(context)
    await saveAnswer(context, ['soup_0_a'], 'fix')
    await saveAnswer({ ...context, uid: 'her' }, ['soup_2_b'], 'unsure')
    const view = await viewOverview(context)
    expect(view).toMatchObject({ body: { answers: { soup_0_a: 'fix', soup_2_b: 'unsure' } } })
    expect(recipe()).toEqual(before)
    expect(docs.get('recipes/soup')?.version).toBe(1)
  })

  it('saves hundreds of answers in short requests, and can take some away', async () => {
    const { context } = store([])
    const keys = Array.from({ length: 150 }, (_, i) => `recipe_${i}_abc`)
    await saveAnswer(context, keys, 'fix')
    const { setDocument } = context.db as unknown as { setDocument: { mock: { calls: Array<[string, string, object, boolean, { fieldPaths: string[] }]> } } }
    expect(setDocument.mock.calls.every(([, , , , { fieldPaths }]) => fieldPaths.length <= 60)).toBe(true)
    await saveAnswer(context, keys.slice(1), null)
    expect(await viewOverview(context)).toMatchObject({ body: { answers: { recipe_0_abc: 'fix' } } })
    const { body } = await viewOverview(context)
    expect(Object.keys((body as { answers: object }).answers)).toHaveLength(1)
  })

  it('settles an amount with the recipe’s web page, and carries on when the page is gone', async () => {
    const { context } = store([
      madeUpRecipe({ lines: ['1 1/2 tsp salt'], extra: { sourceUrl: 'https://example.com/stew' } }),
    ])
    const page = { title: '', sourceUrl: '', sourceLabel: '', sourceText: '', steps: [] }
    const read = async () => ({ ...page, ingredients: [{ name: 'salt', amount: '', original: '1 1/2 tsp salt' }] })
    expect(await checkWithWebPage(context, 'soup', read)).toMatchObject({
      body: { isRead: true, recipe: { findings: [{ level: 'sure' }] } },
    })
    const gone = async () => Promise.reject(new Error('404'))
    expect(await checkWithWebPage(context, 'soup', gone)).toMatchObject({
      body: { isRead: false, recipe: { findings: [{ level: 'unclear' }] } },
    })
  })
})

describe('correcting', () => {
  it('puts the number back everywhere the recipe keeps it, and only there', async () => {
    const stew = beefStew()
    const { context, recipe } = store([{ ...stew, cookingLayout: layoutOf(stew), normalizationStatus: 'complete' }])
    const view = await checked(context)
    expect(view.findings.map(({ food, level }) => [food, level])).toEqual([
      ['beef chuck', 'sure'],
      ['diced tomatoes', 'likely'],
    ])
    const result = await fixRecipe(context, { id: 'soup', version: view.version, keys: view.findings.map(({ key }) => key) })
    expect(result).toMatchObject({ body: { status: 'fixed', fix: { notInFormatted: [] } } })

    const after = recipe()
    expect(after.ingredients).toMatchObject([
      { name: 'beef chuck', amount: '1½ lbs', quantity: 1.5, unit: 'lb', prep: 'cubed', original: '1 1/2 pounds beef chuck, cubed' },
      stew.ingredients![1],
      { name: 'diced tomatoes', amount: '1 can', quantity: 1, unit: 'can', note: '14-ounce' },
      stew.ingredients![3],
    ])
    const [beef, wine, tomatoes] = after.cookingLayout!.ingredientGroups[0].items
    expect(beef).toMatchObject({ amount: '1½ lbs', quantity: 1.5, aisle: 'Meat & Seafood' })
    expect(wine).toMatchObject({ amount: '½ cup', quantity: 0.5 })
    expect(tomatoes).toMatchObject({ amount: '1 can', quantity: 1, unit: 'can', note: '14-ounce' })
    const steps = after.cookingLayout!.stepPhases[0].steps.map((step) => step.segments.map((s) => s.value).join(''))
    expect(steps).toEqual([
      'Brown the 1½ lbs beef chuck until dark.',
      'Add ½ cup red wine, the tomatoes and salt. Simmer.',
    ])
    expect(after.sourceText).toContain('- 1 1/2 pounds beef chuck, cubed')
    expect(after.sourceText).toContain('- 1 14-ounce can diced tomatoes')
    expect(after.sourceText).toContain('- 1/2 cup red wine')
    expect(after.structuredIngredients![0].amount).toBe(1.5)
    expect(after.steps).toEqual(stew.steps)
    expect((await checked(context)).findings).toEqual([])
  })

  it('changes only what was picked', async () => {
    const { context, recipe } = store([beefStew()])
    const view = await checked(context)
    await fixRecipe(context, { id: 'soup', version: view.version, keys: [view.findings[1].key] })
    expect(recipe().ingredients![0]).toMatchObject({ amount: '½ lb', quantity: 0.5 })
    expect(recipe().ingredients![2]).toMatchObject({ amount: '1 can' })
  })

  it('writes nothing when the recipe was saved in the meantime', async () => {
    const { context, write, recipe, docs } = store([beefStew()])
    const view = await checked(context)
    write('recipes/soup', { ...recipe(), title: 'Her stew' })
    const before = recipe()
    const result = await fixRecipe(context, { id: 'soup', version: view.version, keys: [view.findings[0].key] })
    expect(result).toEqual({ status: 200, body: { status: 'changed' } })
    expect(recipe()).toEqual(before)
    expect([...docs.keys()].some((path) => path.startsWith('amount_fixes/'))).toBe(false)
  })

  it('writes nothing for an answer that belongs to another line, or while the AI is busy', async () => {
    const { context, recipe, write } = store([beefStew()])
    const view = await checked(context)
    expect(await fixRecipe(context, { id: 'soup', version: view.version, keys: ['soup_0_other'] })).toMatchObject({
      body: { status: 'changed' },
    })
    write('recipes/soup', { ...recipe(), normalizationStatus: 'processing' })
    const again = await checked(context)
    const busy = await fixRecipe(context, { id: 'soup', version: again.version, keys: [again.findings[0].key] })
    expect(busy).toMatchObject({ status: 409 })
    expect(recipe().ingredients![0].quantity).toBe(0.5)
  })

  it('says so when the formatted version lists the food differently', async () => {
    const stew = beefStew()
    const layout = layoutOf(stew)
    layout.ingredientGroups[0].items[0] = { name: 'stew meat', amount: 'some' }
    const { context } = store([{ ...stew, cookingLayout: layout }])
    const view = await checked(context)
    const result = await fixRecipe(context, { id: 'soup', version: view.version, keys: [view.findings[0].key] })
    expect(result).toMatchObject({ body: { fix: { notInFormatted: ['beef chuck'] } } })
  })

  const lay = (items: Array<[string, number, string]>, steps: string[]): CookingLayout => ({
    equipment: [], tags: [], allergens: [],
    ingredientGroups: [{ label: 'All', items: items.map(([name, quantity, unit]) => ({ name, amount: '', quantity, unit })) }],
    stepPhases: [{ title: 'Cook', steps: steps.map((text) => ({ leadIn: '', segments: parseStepMarkup(text) })) }],
  })
  /** Puts right what the check is sure or nearly sure of, and gives back every place an amount is kept. */
  async function fixAll(recipe: SavedRecipe) {
    const { context, recipe: saved } = store([recipe])
    const view = await checked(context)
    const keys = view.findings.filter(({ level }) => level !== 'unclear').map(({ key }) => key)
    const result = await fixRecipe(context, { id: 'soup', version: view.version, keys })
    if (result.status !== 200 || result.body.status !== 'fixed') throw new Error('not fixed')
    const after = saved()
    return {
      list: after.ingredients!.map(({ quantity }) => quantity),
      layout: after.cookingLayout?.ingredientGroups[0].items.map(({ quantity }) => quantity),
      shopping: after.structuredIngredients?.map(({ amount }) => amount),
      steps: after.cookingLayout?.stepPhases[0].steps.map((step) => step.segments.map(({ value }) => value).join('')),
      notInFormatted: result.body.fix.notInFormatted,
    }
  }

  it('never touches a food with nearly the same name', async () => {
    const butter = madeUpRecipe({
      lines: ['1 1/2 cups butter, softened', '1/2 cup peanut butter'],
      shopping: [[1.5, 'cups', 'butter'], [0.5, 'cup', 'peanut butter']],
      extra: { cookingLayout: lay([['butter', 1.5, 'cup'], ['peanut butter', 0.5, 'cup']], ['Mix.']) },
    })
    expect(await fixAll(butter)).toMatchObject({
      list: [1.5, 0.5], layout: [1.5, 0.5], shopping: [1.5, 0.5], notInFormatted: [],
    })
    const sugar = madeUpRecipe({
      lines: ['1 1/2 cups sugar', '1/2 cup brown sugar'],
      extra: { cookingLayout: lay([['brown sugar', 0.5, 'cup'], ['sugar', 0.5, 'cup']], ['Mix.']) },
    })
    expect(await fixAll(sugar)).toMatchObject({ list: [1.5, 0.5], layout: [0.5, 1.5], notInFormatted: [] })
  })

  it('tells two lines of the same food apart, or leaves them and says so', async () => {
    const lines = ['1 1/2 teaspoons salt', '1/2 teaspoon salt']
    const both = lay([['salt', 0.5, 'tsp'], ['salt', 0.5, 'tsp']], ['Mix.'])
    expect(await fixAll(madeUpRecipe({ lines, extra: { cookingLayout: both } }))).toMatchObject({
      list: [1.5, 0.5], layout: [1.5, 0.5], notInFormatted: [],
    })
    const one = lay([['salt', 0.5, 'tsp']], ['Mix.'])
    expect(await fixAll(madeUpRecipe({ lines, extra: { cookingLayout: one } }))).toMatchObject({
      list: [1.5, 0.5], layout: [0.5], notInFormatted: ['salt'],
    })
    const shopping: Array<[number, string, string]> = [[1.5, 'tsp', 'salt'], [0.5, 'tsp', 'salt']]
    const saved = await fixAll(madeUpRecipe({ lines, shopping }))
    expect(saved).toMatchObject({ list: [1.5, 0.5], shopping: [1.5, 0.5] })
  })

  it('changes an amount in a formatted step only when it belongs to that food', async () => {
    const milk = madeUpRecipe({
      lines: ['1 1/2 cups sugar', '1/2 cup milk'],
      extra: { cookingLayout: lay([['sugar', 0.5, 'cup'], ['milk', 0.5, 'cup']], ['Whisk the sugar with {{½ cup}} milk.']) },
    })
    expect(await fixAll(milk)).toMatchObject({
      layout: [1.5, 0.5], steps: ['Whisk the sugar with ½ cup milk.'], notInFormatted: ['sugar'],
    })
    const meat = madeUpRecipe({
      lines: ['1 1/2 pounds beef', '1 1/2 pounds pork'],
      shopping: [[1.5, 'lb', 'beef'], [1.5, 'lb', 'pork']],
      extra: { cookingLayout: lay([['beef', 0.5, 'lb'], ['pork', 0.5, 'lb']], ['Mix {{½ lb}} beef with {{½ lb}} pork.']) },
    })
    expect(await fixAll(meat)).toMatchObject({
      layout: [1.5, 1.5], steps: ['Mix 1½ lbs beef with 1½ lbs pork.'], notInFormatted: [],
    })
  })

  it('also corrects a line that only the web page showed', async () => {
    const { context, recipe } = store([
      madeUpRecipe({ lines: ['1 1/2 pound ground beef'], shopping: [[0.5, 'lb', 'ground beef']], extra: { sourceUrl: 'https://example.com' } }),
    ])
    expect((await checked(context)).findings).toEqual([])
    const page = { title: '', sourceUrl: '', sourceLabel: '', sourceText: '1 1/2 pound ground beef', steps: [], ingredients: [] }
    const seen = await checkWithWebPage(context, 'soup', async () => page)
    if (seen.status !== 200) throw new Error('refused')
    const [{ key }] = seen.body.recipe.findings
    await fixRecipe(context, { id: 'soup', version: seen.body.recipe.version, keys: [key] })
    expect(recipe().ingredients![0].quantity).toBe(1.5)
  })

  it('keeps a version somebody typed theirs, and leaves an amount from the recipe’s own steps', async () => {
    const recipe = madeUpRecipe({
      lines: ['1 1/2 cups cream', '1 cup rice'],
      shopping: [[1.5, 'cups', 'cream']],
      steps: ['Stir ½ cup cream into the rice.', 'Pour over the rest.'],
    })
    const rows = cleanedUp(['1 1/2 cups cream', '1 cup rice'])
    const cookingLayout: CookingLayout = {
      equipment: [], tags: [], allergens: [],
      ingredientGroups: [{ label: 'Ingredients', items: rows }],
      stepPhases: [{ title: 'Method', steps: [{ leadIn: '', segments: parseStepMarkup('Stir {{½ cup}} cream into the rice.') }] }],
    }
    const { context, recipe: saved } = store([{ ...recipe, cookingLayout }])
    const view = await checked(context)
    await fixRecipe(context, { id: 'soup', version: view.version, keys: [view.findings[0].key] })
    expect(saved().cookingLayout!.stepPhases).toEqual(cookingLayout.stepPhases)
    expect(saved().cookingLayout!.ingredientGroups[0].items[0].quantity).toBe(1.5)
    expect(isLayoutWrittenByPerson(saved())).toBe(true)
  })

  it('undoes a correction exactly, but not over somebody’s later change', async () => {
    const stew = beefStew()
    const { context, recipe, write } = store([{ ...stew, cookingLayout: layoutOf(stew) }])
    const original = recipe()
    const fix = async () => {
      const view = await checked(context)
      const result = await fixRecipe(context, { id: 'soup', version: view.version, keys: view.findings.map((f) => f.key) })
      if (result.status !== 200 || result.body.status !== 'fixed') throw new Error('not fixed')
      return result.body.fix.id
    }
    const first = await fix()
    expect(await viewOverview(context)).toMatchObject({ body: { fixes: [{ id: first }] } })
    expect(await undoFix(context, first)).toEqual({ status: 200, body: { undone: true } })
    expect({ ...recipe(), updatedAt: undefined }).toEqual({ ...original, updatedAt: undefined })
    expect(await viewOverview(context)).toMatchObject({ body: { fixes: [] } })
    expect(await undoFix(context, first)).toMatchObject({ status: 404 })

    const second = await fix()
    const edited = recipe()
    edited.ingredients![3].amount = '2 tsp'
    write('recipes/soup', { ...edited })
    expect(await undoFix(context, second)).toMatchObject({ status: 409 })
    expect(recipe().ingredients![0].quantity).toBe(1.5)
    expect(await undoFix({ ...context, familyId: 'other' }, second)).toMatchObject({ status: 404 })
  })
})

describe('saving', () => {
  it('sends the recipe and the old values to Firestore in one go', async () => {
    const requests: Array<{ url: string; body: string }> = []
    const fetchImpl = (async (url: string, init?: RequestInit) => {
      requests.push({ url: String(url), body: String(init?.body) })
      return Response.json(String(url).includes('batchGet') ? [{ missing: 'x' }] : {})
    }) as unknown as typeof fetch
    const account = { project_id: 'p', client_email: 'e', private_key: 'k', token_uri: 't' }
    const kv = { get: async () => ({ token: 't', expiresAt: 9e12 }) } as unknown as KVNamespace
    const db = new FirebaseRestService(account, { kv, fetchImpl })

    await db.updateDocumentIfUnchanged('recipes', 'r', { a: 1, gone: null }, 'time', [
      { collection: 'amount_fixes', id: 'f', data: { b: 2 } },
    ])
    const { writes } = JSON.parse(requests[0].body)
    expect(writes).toHaveLength(2)
    expect(writes[0]).toMatchObject({ currentDocument: { updateTime: 'time' }, updateMask: { fieldPaths: ['a', 'gone'] } })
    expect(writes[0].update.fields).toEqual({ a: { integerValue: '1' } })
    expect(writes[1].update.name).toMatch(/amount_fixes\/f$/)
    expect(await db.getDocumentsWithVersion('recipes', ['r'], ['title'])).toEqual([])
    expect(JSON.parse(requests[1].body)).toMatchObject({ mask: { fieldPaths: ['title'] } })
  })

  it('compares data without minding the order of fields', () => {
    expect(isSameData({ a: 1, b: [{ c: 1, d: 2 }] }, { b: [{ d: 2, c: 1 }], a: 1 })).toBe(true)
    expect(isSameData({ a: [1, 2] }, { a: [2, 1] })).toBe(false)
  })
})
