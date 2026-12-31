import type { GoogleGenAI } from '@google/genai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RecipeDoc } from '@emilio/culinary'
import type { ModelRole, Slot, TestView } from '$lib/model-test/types'
import { braisedBeef, handPies } from '../../../../tests/ai-test/good-answers'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { LIMIT_USD, TESTED_MODELS } from './models'
import { suggestRecipes } from './pick'
import { readVote, runOne, saveVote, startTest, viewTest } from './run'

const recipe = (id: string, extra: Partial<RecipeDoc> = {}): RecipeDoc => ({
  id,
  familyId: 'fam',
  title: `Soup ${id}`,
  sourceText: `Soup ${id}\n1 cup rice\n2 carrots\n1 tsp salt\nBoil the rice in water for 10 minutes. Add the carrots and salt.`,
  ingredients: [
    { name: 'rice', amount: '1 cup' },
    { name: 'carrots', amount: '2' },
    { name: 'salt', amount: '1 tsp' },
  ],
  steps: ['Boil the rice in water for 10 minutes.', 'Add the carrots and salt.'],
  ...extra,
})

const soupAnswer = {
  ingredientGroups: [
    {
      label: 'Soup',
      items: [
        { name: 'rice', amount: '1 cup', quantity: 1, unit: 'cup' },
        { name: 'carrots', amount: '2', quantity: 2 },
        { name: 'salt', amount: '1 tsp', quantity: 1, unit: 'tsp' },
      ],
    },
  ],
  stepPhases: [
    {
      title: 'Cook',
      steps: [
        { leadIn: 'Boil the rice', markup: 'Boil {{1 cup}} rice in water for 10 minutes.' },
        { leadIn: 'Add the carrots', markup: 'Add the carrots and {{1 tsp}} salt.' },
      ],
    },
  ],
}
const listAnswer = {
  ingredients: ['rice', 'carrots'].map((name) => ({
    name, purchaseAmount: 2, purchaseUnit: 'whole', aisle: 'Produce',
    sources: [{ recipeId: 'r0', recipeTitle: 'Soup r0', originalAmount: '1' }],
  })),
}

/** A small Firestore: documents, versions, and the same "only if unchanged" rule. */
function fakeStore(recipes: RecipeDoc[]) {
  const docs = new Map<string, { data: Record<string, unknown>; version: number }>()
  recipes.forEach((doc) => docs.set(`recipes/${doc.id}`, { data: { ...doc }, version: 1 }))
  const written: string[] = []
  const write = (path: string, data: Record<string, unknown>) => {
    written.push(path)
    docs.set(path, { data, version: (docs.get(path)?.version ?? 0) + 1 })
  }
  const db = {
    getDocument: async (c: string, id: string) => structuredClone(docs.get(`${c}/${id}`)?.data ?? null),
    getDocumentWithVersion: async (c: string, id: string) => {
      const doc = docs.get(`${c}/${id}`)
      await Promise.resolve()
      return doc ? { data: structuredClone(doc.data), updateTime: String(doc.version) } : null
    },
    setDocument: async (c: string, id: string, data: Record<string, unknown>) => write(`${c}/${id}`, data),
    updateDocument: async (c: string, id: string, data: Record<string, unknown>) =>
      write(`${c}/${id}`, { ...docs.get(`${c}/${id}`)?.data, ...data }),
    updateDocumentIfUnchanged: async (c: string, id: string, data: Record<string, unknown>, version: string) => {
      const doc = docs.get(`${c}/${id}`)
      if (String(doc?.version) !== version) throw new FirestoreVersionConflictError()
      write(`${c}/${id}`, { ...doc?.data, ...data })
    },
    runQuery: async () => recipes,
  }
  const test = () => JSON.parse(String(docs.get('model_tests/current')?.data.json))
  return { db: db as unknown as FirebaseRestService, docs, written, test }
}

type Request = { model: string; contents: Array<{ parts: Array<{ text: string }> }> }
const roleOf = (model: string) =>
  (Object.keys(TESTED_MODELS) as ModelRole[]).find((role) => TESTED_MODELS[role].settings.model === model)!

function fakeGemini(answer?: (role: ModelRole, prompt: string) => unknown) {
  const generateContent = vi.fn(async ({ model, contents }: Request) => {
    const prompt = contents.map((c) => c.parts.map((p) => p.text).join('\n')).join('\n')
    const role = roleOf(model)
    const custom = answer?.(role, prompt)
    const body =
      custom ??
      (prompt.includes('Grocery Shopping Assistant')
        ? listAnswer
        : prompt.includes('Hand Pies')
          ? handPies()
          : prompt.includes('Braised Beef')
            ? braisedBeef()
            : soupAnswer)
    return {
      text: typeof body === 'string' ? body : JSON.stringify(body),
      usageMetadata: { promptTokenCount: 2000, candidatesTokenCount: 2000, thoughtsTokenCount: 500 },
    }
  })
  return {
    generateContent,
    opts: {
      geminiApiKey: 'key',
      createGemini: async () => ({ models: { generateContent } }) as unknown as GoogleGenAI,
    },
  }
}

const five = () => Array.from({ length: 5 }, (_, i) => recipe(`r${i}`))
const picks = (recipes: RecipeDoc[]) => recipes.map(({ id }) => ({ id, why: 'because' }))
const slots: Slot[] = ['a', 'b', 'c']

async function started(recipes = five()) {
  const store = fakeStore(recipes)
  const me = { db: store.db, familyId: 'fam', uid: 'emilio' }
  expect((await startTest(me, picks(recipes))).status).toBe(200)
  return { ...store, me }
}
const view = async (me: Parameters<typeof viewTest>[0]) => {
  const answer = await viewTest(me)
  if (answer.status !== 200) throw new Error(answer.body.error)
  return answer.body as TestView
}
async function runAll(me: Parameters<typeof viewTest>[0], opts: Parameters<typeof runOne>[3]) {
  for (const item of (await view(me)).items) {
    await Promise.all(slots.map((slot) => runOne(me, item.key, slot, opts)))
  }
}
const JUDGED = ['r1', 'r2', 'r3', 'r4', 'r5', 'list']

let logged: ReturnType<typeof vi.spyOn>
beforeEach(() => void (logged = vi.spyOn(console, 'error').mockImplementation(() => {})))
afterEach(() => logged.mockRestore())

describe('the AI test', () => {
  it('suggests recipes, and starting it never writes to a recipe', async () => {
    const store = fakeStore(five())
    const me = { db: store.db, familyId: 'fam', uid: 'emilio' }
    const before = await view(me)
    expect(before.phase).toBe('setup')
    expect(before.picks).toHaveLength(5)
    expect(store.written).toEqual([])

    await startTest(me, before.picks)
    await runAll(me, fakeGemini().opts)
    expect(store.written.every((path) => path.startsWith('model_tests/'))).toBe(true)
  })

  it('refuses the wrong number of recipes and recipes of another family', async () => {
    const recipes = [...five().slice(0, 4), recipe('other', { familyId: 'neighbors' })]
    const { db, written } = fakeStore(recipes)
    const me = { db, familyId: 'fam', uid: 'emilio' }
    expect((await startTest(me, picks(recipes.slice(0, 4)))).status).toBe(400)
    expect((await startTest(me, picks([...recipes.slice(0, 4), recipes[0]]))).status).toBe(400)
    expect((await startTest(me, picks(recipes))).status).toBe(404)
    expect(written).toEqual([])
  })

  it('calls all three models with the same words and hides which is which', async () => {
    const { me } = await started()
    const gemini = fakeGemini()
    await Promise.all(slots.map((slot) => runOne(me, 'r1', slot, gemini.opts)))

    const calls = gemini.generateContent.mock.calls.map(([request]) => request)
    expect(calls.map((call) => call.model).sort()).toEqual([
      'gemini-3.1-flash-lite', 'gemini-3.5-flash-lite', 'gemini-helium',
    ])
    expect(new Set(calls.map((call) => JSON.stringify(call.contents))).size).toBe(1)

    const seen = JSON.stringify(await view(me))
    expect(seen).toContain('"status":"done"')
    expect(seen).not.toMatch(/gemini|"role"|"order"|"seconds"|"cents"|spent/i)
  })

  it('mixes the order from recipe to recipe', async () => {
    const { test } = await started()
    const orders = test().items.map((item: { order: string[] }) => [...item.order].sort().join())
    expect(new Set(orders)).toEqual(new Set(['next,strong,today']))
  })

  it('shows names, checks and a verdict only after the last answer, and then fixes the answers', async () => {
    const { me, test } = await started()
    await runAll(me, fakeGemini().opts)
    const slotFor = (item: string, role: ModelRole) =>
      slots[test().items.find((entry: { key: string }) => entry.key === item).order.indexOf(role)]

    for (const key of JUDGED) {
      expect((await view(me)).results).toBeUndefined()
      await saveVote(me, key, { best: slotFor(key, 'next'), no: [slotFor(key, 'strong')] })
    }
    const { results } = await view(me)
    expect(results?.headline).toBe('Gemini 3.5 Flash-Lite is good enough to switch to')
    const [today, next, strong] = results!.models
    expect([today.picked, next.picked, strong.picked]).toEqual([0, 6, 0])
    expect(strong.turnedDown).toBe(6)
    expect(strong.passed).toBe(false)
    // 2,000 in and 2,500 out, thinking included.
    expect(next.centsPerRecipe).toBeCloseTo((2000 * 0.3 + 2500 * 2.5) / 10_000, 5)
    expect(results!.items.find((item) => item.key === 'k1')!.slots.a.problems).toEqual([])

    expect((await saveVote(me, 'r1', { best: 'same', no: [] })).status).toBe(409)
    // Someone else in the family still gets a blind test.
    expect((await view({ ...me, uid: 'megan' })).results).toBeUndefined()
  })

  it("says to stay with today's AI when neither new one gets the answer key right", async () => {
    const { me } = await started()
    const gemini = fakeGemini((role, prompt) => {
      if (role === 'today' || !prompt.includes('Hand Pies')) return undefined
      const answer = handPies()
      Object.assign(answer.ingredientGroups[1].items[0], { amount: '6 cups', quantity: 6 })
      return answer
    })
    await runAll(me, gemini.opts)
    for (const key of JUDGED) await saveVote(me, key, { best: 'same', no: [] })
    const { results } = await view(me)
    expect(results?.headline).toBe("Stay with today's AI for now")
    expect(results!.models[1].marks.find((mark) => mark.label === 'Matches the answer key'))
      .toMatchObject({ passed: false, detail: '1 mistake' })
  })

  it('counts an answer the app would refuse as a failure of that model', async () => {
    const { me } = await started()
    const gemini = fakeGemini((role, prompt) =>
      role === 'next' && /^Title: Soup r0$/m.test(prompt) ? 'not json' : undefined,
    )
    await runAll(me, gemini.opts)
    expect(Object.values((await view(me)).items[0].slots).map((slot) => slot.status).sort())
      .toEqual(['done', 'done', 'failed'])
    for (const key of JUDGED) await saveVote(me, key, { best: 'same', no: [] })
    expect((await view(me)).results!.models[1].marks[0]).toMatchObject({ passed: false, detail: 'failed 1 of 8' })
  })

  it('tries again once when Google does not answer, then says the test is incomplete', async () => {
    const { me } = await started()
    const down = fakeGemini((role) => {
      if (role === 'strong') throw Object.assign(new Error('{"error":"bad JSON"}'), { status: 503 })
      return undefined
    })
    await runAll(me, down.opts)
    const waiting = (await view(me)).items.flatMap((i) => Object.values(i.slots)).filter((s) => s.status === 'waiting')
    expect(waiting).toHaveLength(8)
    await runAll(me, down.opts)
    for (const key of JUDGED) await saveVote(me, key, { best: 'same', no: [] })
    expect((await view(me)).results?.headline).toBe('The test is not complete')
  })

  it('does not pay twice for a version that is already there or on its way', async () => {
    const { me } = await started()
    const gemini = fakeGemini()
    await Promise.all([runOne(me, 'r1', 'a', gemini.opts), runOne(me, 'r1', 'a', gemini.opts)])
    await runOne(me, 'r1', 'a', gemini.opts)
    expect(gemini.generateContent).toHaveBeenCalledTimes(1)
  })

  it('never spends more than the limit, even when every answer is as long as it can be', async () => {
    const { me, test } = await started()
    let billed = 0
    const createGemini = async () =>
      ({
        models: {
          generateContent: async ({ model }: Request) => {
            const { price } = TESTED_MODELS[roleOf(model)]
            const usage = { promptTokenCount: 17_000, candidatesTokenCount: 12_000 }
            billed += (usage.promptTokenCount * price.input + usage.candidatesTokenCount * price.output) / 1e6
            // A made-up time makes the app ask a second time.
            const answer = structuredClone(soupAnswer)
            answer.stepPhases[0].steps[0].markup += ' Rest 99 minutes.'
            return { text: JSON.stringify(answer), usageMetadata: usage }
          },
        },
      }) as unknown as GoogleGenAI
    await runAll(me, { geminiApiKey: 'k', createGemini })
    await runAll(me, { geminiApiKey: 'k', createGemini })
    expect((await view(me)).items.flatMap((i) => Object.values(i.slots)).every((s) => s.status === 'failed')).toBe(true)
    expect(billed).toBeGreaterThan(LIMIT_USD / 2)
    expect(billed).toBeLessThanOrEqual(LIMIT_USD)
    expect(test().spentUsd).toBeLessThanOrEqual(LIMIT_USD)
  })

  it('gives up on a slow answer and keeps its share of the limit', async () => {
    const { me, test } = await started()
    const createGemini = async () =>
      ({
        models: {
          generateContent: ({ config }: { config: { abortSignal: AbortSignal } }) =>
            new Promise((_, reject) =>
              config.abortSignal.addEventListener('abort', () => reject(config.abortSignal.reason)),
            ),
        },
      }) as unknown as GoogleGenAI
    const answer = await runOne(me, 'r1', 'a', { geminiApiKey: 'k', createGemini, timeoutMs: 20 })
    expect(answer.body).toEqual({ slot: { status: 'failed' } })
    expect(test().spentUsd).toBeGreaterThan(0)
  })

  it('keeps other families out', async () => {
    const { me } = await started()
    const other = { ...me, familyId: 'neighbors' }
    const gemini = fakeGemini()
    expect((await viewTest(other)).status).toBe(403)
    expect((await runOne(other, 'r1', 'a', gemini.opts)).status).toBe(403)
    expect((await saveVote(other, 'r1', { best: 'a', no: [] })).status).toBe(403)
    expect(gemini.generateContent).not.toHaveBeenCalled()
  })
})

describe('readVote', () => {
  it('only takes answers the page can give', () => {
    expect(readVote({ best: 'b', no: ['c', 'c'] })).toEqual({ best: 'b', no: ['c'] })
    expect(readVote({ best: 'same', no: [] })).toEqual({ best: 'same', no: [] })
    for (const bad of [null, {}, { best: 'd', no: [] }, { best: 'a', no: 'b' }, { best: 'a', no: ['x'] }]) {
      expect(readVote(bad)).toBeNull()
    }
  })
})

describe('suggestRecipes', () => {
  it('takes tamales first, then recipes that differ', () => {
    const many = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `food ${i}`, amount: '1' }))
    const all = [
      recipe('plain', { title: 'Plain', ingredients: many(10) }),
      recipe('tiny', { title: 'Tiny', ingredients: many(4) }),
      recipe('big', {
        title: 'Big', ingredients: many(22),
        ingredientGroups: [
          { header: 'A', startIndex: 0, endIndex: 9 },
          { header: 'B', startIndex: 10, endIndex: 21 },
        ],
      }),
      recipe('timed', { title: 'Timed', steps: ['Cook 5 minutes, then 6 minutes.', 'Bake 10 minutes at 400°F for 1 hour.'] }),
      recipe('tamal', { title: 'Red Chile Pork Tamales' }),
      recipe('page', { title: 'Whole web page', sourceText: 'x'.repeat(20_000) }),
      recipe('photo', { title: 'Only a photo', ingredients: [], steps: [] }),
    ]
    expect(suggestRecipes(all).map((pick) => pick.id)).toEqual(['tamal', 'big', 'tiny', 'timed', 'plain'])
  })
})
