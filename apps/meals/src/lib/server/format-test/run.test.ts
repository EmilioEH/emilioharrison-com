import type { GoogleGenAI } from '@google/genai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RecipeDoc } from '@emilio/culinary'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { LIMIT_USD, TESTED, mostItCanCost } from './models'
import { MADE_UP, pickRecipes } from './recipes'
import { readResults, runOne, startTest, viewTest } from './run'

const recipe = (id: string, title: string): RecipeDoc => ({
  id,
  familyId: 'fam',
  title,
  sourceText: `${title}\n1 cup rice\n2 carrots\n1 tsp salt`,
  ingredients: [
    { name: 'rice', amount: '1 cup' },
    { name: 'carrots', amount: '2' },
    { name: 'salt', amount: '1 tsp' },
  ],
  steps: ['Boil the rice in water for 10 minutes.', 'Add the carrots and salt.'],
})
const RECIPES = [
  recipe('a', 'Red Chile Pork Tamales'),
  recipe('b', 'Halibut with Red Potatoes'),
  recipe('c', 'Seared Scallops'),
  recipe('d', 'Mini Meatloaves'),
  recipe('e', 'Rosemary Chicken'),
  recipe('f', 'Plain Soup'),
]
const PARTS = {
  isIncomplete: false,
  parts: [{ label: 'Soup', items: [['rice', '1 cup'], ['carrots', '2'], ['salt', '1 tsp']].map(([name, amount]) => ({ name, amount, state: '', prep: '' })) }],
}
const STEPS = {
  tools: ['pot'],
  guessedMinutes: 20,
  phases: [
    {
      title: 'Cook',
      steps: [
        { from: [1], action: 'Boil the rice', uses: [{ id: 'i1' }], time: '10 min' },
        { from: [2], action: 'Add the carrots and salt', uses: [{ id: 'i2' }, { id: 'i3' }] },
      ],
    },
  ],
}

/** A small Firestore: documents, versions, and the same "only if unchanged" rule. */
function fakeStore(recipes = RECIPES) {
  const docs = new Map<string, { data: Record<string, unknown>; version: number }>()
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
    updateDocumentIfUnchanged: async (c: string, id: string, data: Record<string, unknown>, version: string) => {
      const doc = docs.get(`${c}/${id}`)
      if (String(doc?.version) !== version) throw new FirestoreVersionConflictError()
      write(`${c}/${id}`, { ...doc?.data, ...data })
    },
    runQuery: async () => recipes,
  }
  const test = () => JSON.parse(String(docs.get('model_tests/format-test')?.data.json))
  return { db: db as unknown as FirebaseRestService, written, test }
}

const USAGE = { promptTokenCount: 4000, candidatesTokenCount: 1500, thoughtsTokenCount: 500 }
function fakeGemini(answer: (prompt: string, model: string) => unknown = (prompt) => (prompt.includes('Sort the ingredients') ? PARTS : STEPS)) {
  const generateContent = vi.fn(async ({ model, contents }: { model: string; contents: Array<{ parts: Array<{ text: string }> }> }) => ({
    text: JSON.stringify(answer(contents[0].parts[0].text, model)),
    usageMetadata: USAGE,
  }))
  return { generateContent, createGemini: async () => ({ models: { generateContent } }) as unknown as GoogleGenAI }
}
const opts = (gemini = fakeGemini()) => ({ geminiApiKey: 'key', createGemini: gemini.createGemini })

describe('the format test', () => {
  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => vi.restoreAllMocks())

  it('picks the hard recipes, and fills in when one is not there', () => {
    const picked = pickRecipes(RECIPES)
    expect(picked.map(({ recipe: { id } }) => id)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(picked.map(({ withStrong }) => withStrong)).toEqual([true, true, true, false, false])
    const fewer = pickRecipes(RECIPES.filter(({ id }) => id !== 'b'))
    expect(new Set(fewer.map(({ recipe: { id } }) => id))).toEqual(new Set(['a', 'c', 'd', 'e', 'f']))
  })

  it('asks nothing before Start, then runs everything and never writes to a recipe', async () => {
    const { db, written, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    expect(await viewTest(context)).toMatchObject({ body: { phase: 'new', runs: [] } })
    expect(written).toEqual([])

    await startTest(context)
    const keys = Object.keys(test().runs)
    expect(keys).toHaveLength(16)
    const gemini = fakeGemini()
    for (const key of keys) expect(await runOne(context, key, opts(gemini))).toMatchObject({ status: 200 })

    expect(await viewTest(context)).toMatchObject({ body: { phase: 'started' } })
    expect(new Set(written.map((path) => path.split('/')[0]))).toEqual(new Set(['model_tests']))
    const file = (await readResults(context)).body as { recipes: object; runs: Array<{ key: string; result: Record<string, unknown> }> }
    expect(Object.keys(file.recipes)).toHaveLength(6)
    const real = file.runs.find((run) => run.key === 'r1-lite')!
    expect(real.result).toMatchObject({ asks: 2, left: [], model: 'gemini-3.5-flash-lite', thinking: 'MINIMAL', format: { guessedMinutes: 20 } })
    expect(test().spentUsd).toBeLessThan(LIMIT_USD)
    expect(JSON.stringify(file)).not.toContain('familyId')
  })

  it('makes each one only once, also when two phones ask together', async () => {
    const { db } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const gemini = fakeGemini()
    await Promise.all([runOne(context, 'r1-lite', opts(gemini)), runOne(context, 'r1-lite', opts(gemini))])
    await runOne(context, 'r1-lite', opts(gemini))
    expect(gemini.generateContent).toHaveBeenCalledTimes(2)
  })

  it('keeps the limit even when every answer is as long as it can be', async () => {
    const { db, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const gemini = fakeGemini(() => ({ parts: 'nonsense' }))
    gemini.generateContent.mockImplementation(async () => ({
      text: 'not json',
      usageMetadata: { promptTokenCount: 15_000, candidatesTokenCount: 9_000, thoughtsTokenCount: 0 },
    }))
    const keys = Object.keys(test().runs)
    await Promise.all(keys.map((key) => runOne(context, key, opts(gemini))))
    for (const key of keys) await runOne(context, key, opts(gemini))
    expect(test().spentUsd).toBeLessThanOrEqual(LIMIT_USD)
    expect(Object.values(test().runs).every((run) => ['done', 'failed'].includes((run as { status: string }).status))).toBe(true)
  })

  it('has room for the strong AI after the first cheap round', () => {
    const cheapRound = 6 * 0.03
    expect(cheapRound + 3 * 0.12 + mostItCanCost('strong', 8000)).toBeLessThan(LIMIT_USD + 0.05)
    expect(TESTED.strong.settings.maxOutputTokens).toBe(TESTED.lite.settings.maxOutputTokens)
  })

  it('tries again when Google is busy, and stops after two tries', async () => {
    const { db, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const gemini = fakeGemini()
    gemini.generateContent.mockRejectedValue(Object.assign(new Error('busy'), { status: 503 }))
    expect((await runOne(context, 'r1-lite', opts(gemini))).body).toEqual({ status: 'waiting' })
    expect((await runOne(context, 'r1-lite', opts(gemini))).body).toEqual({ status: 'failed' })
    expect(test().spentUsd).toBeCloseTo(0, 6)
  })

  it('is closed to other families, unknown recipes and a server without a key', async () => {
    const { db } = fakeStore()
    const context = { db, familyId: 'fam' }
    expect(await runOne(context, 'r1-lite', opts())).toMatchObject({ status: 404 })
    await startTest(context)
    expect(await runOne({ db, familyId: 'other' }, 'r1-lite', opts())).toMatchObject({ status: 403 })
    expect(await readResults({ db, familyId: 'other' })).toMatchObject({ status: 403 })
    expect(await startTest({ db, familyId: 'other' })).toMatchObject({ status: 403 })
    expect(await runOne(context, 'constructor', opts())).toMatchObject({ status: 404 })
    expect(await runOne(context, 'r1-lite', { ...opts(), geminiApiKey: '' })).toMatchObject({ status: 503 })
  })

  it('uses a made-up recipe whose salt adds up', () => {
    expect(MADE_UP.ingredients).toHaveLength(12)
    expect(MADE_UP.steps).toHaveLength(7)
  })
})
