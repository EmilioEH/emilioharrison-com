import type { GoogleGenAI } from '@google/genai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RecipeDoc } from '@emilio/culinary'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { LIMIT_USD, MAX_OUTPUT_TOKENS } from './cost'
import { MADE_UP } from './made-up'
import { readResults, runOne, startTest, viewTest } from './run'
import { findTamales } from './tamales'

const recipe = (id: string, title: string, foods: string[], more: Partial<RecipeDoc> = {}): RecipeDoc => ({
  id,
  familyId: 'fam',
  title,
  ingredients: foods.map((name) => ({ name, amount: '1 cup' })),
  steps: ['Boil everything in water for 10 minutes.', 'Serve it.'],
  ...more,
})
const FORMATTED = {
  equipment: [],
  tags: [],
  allergens: [],
  ingredientGroups: [],
  stepPhases: [
    {
      title: 'Cook',
      steps: [{ leadIn: 'Steam', segments: [], action: 'Steam' }],
    },
  ],
} as unknown as RecipeDoc['cookingLayout']
const RECIPES = [
  recipe('a', 'Chicken Tamale Pie', ['chicken', 'cornmeal']),
  recipe('b', 'Christmas Eve', ['masa harina', 'corn husks', 'pork'], {
    cookingLayout: FORMATTED,
  }),
  // Too long for the first test, which is why that one skipped it.
  recipe('c', 'Red Chile Pork Tamales', ['masa harina', 'pork'], {
    cookingLayout: FORMATTED,
    sourceText: 'x'.repeat(20_000),
  }),
  recipe('d', 'Plain Soup', ['rice']),
]

/** A small Firestore: documents, versions, and the same "only if unchanged" rule. */
function fakeStore(recipes = RECIPES) {
  const docs = new Map<string, { data: Record<string, unknown>; version: number }>()
  for (const doc of recipes) docs.set(`recipes/${doc.id}`, { data: { ...doc }, version: 1 })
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
  const test = () => JSON.parse(String(docs.get('model_tests/live-format-test')?.data.json))
  return { db: db as unknown as FirebaseRestService, written, test }
}

const PARTS = {
  isIncomplete: false,
  tags: [],
  allergens: [],
  parts: [
    {
      label: 'Jar',
      items: [
        ['lemons', '6'],
        ['kosher salt', '½ cup'],
        ['fresh lemon juice', '1 cup'],
      ].map(([name, amount]) => ({ name, amount, state: '', prep: '' })),
    },
  ],
}
const STEPS = {
  tools: ['jar'],
  phases: [
    {
      title: 'Pack',
      steps: [
        {
          from: [1],
          action: 'Salt the lemons',
          uses: [{ id: 'i1' }, { id: 'i2' }],
        },
        { from: [2], action: 'Press them into the jar', uses: [{ id: 'i3' }] },
        { from: [3], action: 'Store the jar', uses: [], time: '3 weeks' },
      ],
    },
  ],
}
function fakeGemini(
  usage = {
    promptTokenCount: 4000,
    candidatesTokenCount: 700,
    thoughtsTokenCount: 200,
  },
) {
  const generateContent = vi.fn(async ({ contents }: { contents: Array<{ parts: Array<{ text: string }> }> }) => ({
    text: JSON.stringify(contents[0].parts[0].text.includes('Sort the ingredients') ? PARTS : STEPS),
    usageMetadata: usage,
  }))
  return {
    generateContent,
    createGemini: async () => ({ models: { generateContent } }) as unknown as GoogleGenAI,
  }
}
const opts = (gemini = fakeGemini()) => ({
  geminiApiKey: 'key',
  createGemini: gemini.createGemini,
})
type File = {
  spentCents: number
  tamales: string[]
  runs: Array<{
    key: string
    status: string
    right?: object
    input: { title: string }
    result: Record<string, unknown> & { asked: Array<Record<string, unknown>> }
  }>
}

describe('the format test', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })
  afterEach(() => vi.restoreAllMocks())

  it('finds the tamales by title, ingredients and the format they were tried in', () => {
    expect(findTamales(RECIPES).map(({ id }) => id)).toEqual(['c', 'b', 'a'])
    expect(findTamales([RECIPES[3]])).toEqual([])
  })

  it('asks nothing before Start, then runs everything and never writes to a recipe', async () => {
    const { db, written, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    expect(await viewTest(context)).toMatchObject({
      body: { phase: 'new', runs: [] },
    })
    expect(written).toEqual([])

    await startTest(context)
    const keys = Object.keys(test().runs)
    expect(keys).toEqual(['tamales', ...MADE_UP.map(({ key }) => key)])
    const gemini = fakeGemini()
    for (const key of keys) await runOne(context, key, opts(gemini))

    expect(await viewTest(context)).toMatchObject({
      body: { phase: 'started', hasTamales: true },
    })
    expect(new Set(written.map((path) => path.split('/')[0]))).toEqual(new Set(['model_tests']))
    const file = (await readResults(context)).body as File
    expect(file.runs.every(({ status }) => status === 'done')).toBe(true)
    expect(file.runs[0].input.title).toBe('Red Chile Pork Tamales')
    expect(file.tamales).toHaveLength(3)
    expect(file.spentCents).toBeLessThan(LIMIT_USD * 100)
    expect(JSON.stringify(file)).not.toContain('familyId')

    const lemons = file.runs.find(({ key }) => key === 'very-short')!
    expect(lemons.right).toBeDefined()
    expect(lemons.result).toMatchObject({
      left: [],
      layout: { stepPhases: [{ steps: [{}, {}, {}] }] },
    })
    expect(lemons.result.asked).toHaveLength(2)
    expect(lemons.result.asked[0]).toMatchObject({
      answer: JSON.stringify(PARTS),
      inputTokens: 4000,
      outputTokens: 900,
    })
    // A wrong answer is in the file with what the checks said about it.
    const chili = file.runs.find(({ key }) => key === 'notes-at-the-end')!
    expect(String(chili.result.asked[1].sentBack)).toContain('These look wrong')
  })

  it('says so when there are no tamales', async () => {
    const { db } = fakeStore([RECIPES[3]])
    await startTest({ db, familyId: 'fam' })
    expect(await viewTest({ db, familyId: 'fam' })).toMatchObject({
      body: { hasTamales: false },
    })
  })

  it('makes each one only once, also when two phones ask together', async () => {
    const { db } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const gemini = fakeGemini()
    await Promise.all([runOne(context, 'very-short', opts(gemini)), runOne(context, 'very-short', opts(gemini))])
    await runOne(context, 'very-short', opts(gemini))
    expect(gemini.generateContent).toHaveBeenCalledTimes(2)
  })

  it('keeps the limit even when every answer is as long as it can be', async () => {
    const { db, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const usage = {
      promptTokenCount: 15_000,
      candidatesTokenCount: MAX_OUTPUT_TOKENS,
      thoughtsTokenCount: 0,
    }
    const gemini = fakeGemini(usage)
    const keys = Object.keys(test().runs)
    await Promise.all(keys.map((key) => runOne(context, key, opts(gemini))))
    for (const key of keys) await runOne(context, key, opts(gemini))
    const real = gemini.generateContent.mock.calls.length * ((15_000 * 1.5 + MAX_OUTPUT_TOKENS * 7.5) / 1_000_000)
    expect(real).toBeLessThanOrEqual(LIMIT_USD)
    expect(test().spentUsd).toBeCloseTo(real, 6)
    expect(
      Object.values(test().runs).every((run) => ['done', 'failed'].includes((run as { status: string }).status)),
    ).toBe(true)
  })

  it('tries again when Google is busy, and stops after three tries', async () => {
    const { db, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const gemini = fakeGemini()
    gemini.generateContent.mockRejectedValue(Object.assign(new Error('busy'), { status: 503 }))
    const statuses = []
    for (let i = 0; i < 3; i++) statuses.push((await runOne(context, 'gap', opts(gemini))).body)
    expect(statuses).toEqual([{ status: 'waiting' }, { status: 'waiting' }, { status: 'failed' }])
    expect(test().spentUsd).toBeCloseTo(0, 6)
  })

  it('counts an answer that never came as the most it can cost', async () => {
    const { db, test } = fakeStore()
    const context = { db, familyId: 'fam' }
    await startTest(context)
    const gemini = fakeGemini()
    gemini.generateContent.mockRejectedValue(new Error('This operation was aborted'))
    expect((await runOne(context, 'gap', opts(gemini))).body).toEqual({
      status: 'failed',
    })
    expect(test().spentUsd).toBeGreaterThan(0.12)
  })

  it('is closed to other families, unknown recipes and a server without a key', async () => {
    const { db } = fakeStore()
    const context = { db, familyId: 'fam' }
    expect(await runOne(context, 'gap', opts())).toMatchObject({ status: 404 })
    await startTest(context)
    expect(await runOne({ db, familyId: 'other' }, 'gap', opts())).toMatchObject({ status: 403 })
    expect(await readResults({ db, familyId: 'other' })).toMatchObject({
      status: 403,
    })
    expect(await startTest({ db, familyId: 'other' })).toMatchObject({
      status: 403,
    })
    expect(await runOne(context, 'constructor', opts())).toMatchObject({
      status: 404,
    })
    expect(await runOne(context, 'gap', { ...opts(), geminiApiKey: '' })).toMatchObject({ status: 503 })
  })

  it('has right answers about lines that are really in the recipes', () => {
    expect(new Set(MADE_UP.map(({ key }) => key)).size).toBe(10)
    for (const { input, right } of MADE_UP) {
      const lines = [...(input.steps ?? []), ...(input.sourceText ?? '').split('\n')]
      for (const piece of [...right.notes, ...right.cooking])
        expect(
          lines.filter((line) => line.includes(piece)),
          piece,
        ).toHaveLength(1)
    }
  })
})
