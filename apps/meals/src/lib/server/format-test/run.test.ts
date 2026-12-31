import type { GoogleGenAI } from '@google/genai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RecipeDoc } from '@emilio/culinary'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { LIMIT_USD } from './models'
import { findTamales, withStateWords } from './recipes'
import { readResults, runOne, startTest, viewTest } from './run'

const LINES = [
  { name: 'rice', amount: '1 cup', original: '1 cup rice' },
  { name: 'carrots', amount: '2', original: '2 carrots' },
  { name: 'salt', amount: '1 tsp', original: '1 tsp salt' },
]
const COOK = ['Boil the rice in water for 10 minutes.', 'Add the carrots and salt.']
const inputOf = (title: string) => ({ title, ingredients: LINES, steps: COOK })
const recipe = (id: string, title: string, more: Partial<RecipeDoc> = {}): RecipeDoc => ({
  id,
  familyId: 'fam',
  title,
  sourceText: `${title}\n1 cup rice\n2 carrots\n1 tsp salt`,
  ingredients: LINES.map((line) => (line.name === 'carrots' ? { ...line, prep: 'peeled and chopped' } : line)),
  steps: COOK,
  ...more,
})
const RECIPES = [
  recipe('a', 'Sweet Corn Tamales'),
  recipe('b', 'Red Chile Pork Tamales', { sourceText: 'A long web page. '.repeat(5_000) }),
  recipe('c', 'Soup 1'),
  recipe('d', 'Stew'),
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
function fakeStore(recipes = RECIPES, hasFirstRound = true) {
  const docs = new Map<string, { data: Record<string, unknown>; version: number }>()
  const written: string[] = []
  const write = (path: string, data: Record<string, unknown>) => {
    written.push(path)
    docs.set(path, { data, version: (docs.get(path)?.version ?? 0) + 1 })
  }
  if (hasFirstRound) {
    // The first round, as it was left: six recipes, four of them done by the strong Gemini.
    const items = ['r1', 'r2', 'r3', 'r4', 'r5', 'made-up']
    const runs = Object.fromEntries(
      items.flatMap((item, i) => [
        [`${item}-lite`, { item, way: 'lite', status: 'done', tries: 1 }],
        ...([3, 4].includes(i) ? [] : [[`${item}-strong`, { item, way: 'strong', status: 'done', tries: 1 }]]),
      ]),
    )
    const seed = (id: string, value: unknown) =>
      docs.set(`model_tests/${id}`, { data: { familyId: 'fam', json: JSON.stringify(value) }, version: 1 })
    seed('format-test', { runs, spentUsd: 0.29 })
    items.forEach((item, i) => {
      seed(`format-item-${item}`, inputOf(`Soup ${i + 1}`))
      if (![3, 4].includes(i)) seed(`format-result-${item}-strong`, { cents: 3, first: [], left: [], model: 'gemini-helium' })
    })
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
  const test = () => JSON.parse(String(docs.get('model_tests/format-test-2')?.data.json))
  const saved = (id: string) => JSON.parse(String(docs.get(`model_tests/${id}`)?.data.json))
  return { saved, db: db as unknown as FirebaseRestService, written, test }
}

const sorts = (prompt: string) => prompt.includes('Sort the ingredients')

type Asked = { model: string; prompt: string; body: Record<string, any> }
/** The real Anthropic SDK runs against this instead of the network. */
function fakeAis() {
  const asked: Asked[] = []
  const usage = { gemini: { promptTokenCount: 4000, candidatesTokenCount: 1500, thoughtsTokenCount: 500 }, claude: { input_tokens: 5000, output_tokens: 3000 } }
  const claude = vi.fn((_asked: Asked): Response | undefined => undefined)
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: unknown, init: RequestInit) => {
      expect(String(url)).toBe('https://api.anthropic.com/v1/messages')
      expect(new Headers(init.headers).get('authorization')).toBe('Bearer claude-key')
      const body = JSON.parse(String(init.body))
      const one = { model: body.model, prompt: body.messages[0].content, body }
      asked.push(one)
      return (
        claude(one) ??
        Response.json({
          id: 'msg', type: 'message', role: 'assistant', model: body.model, stop_reason: 'end_turn', stop_sequence: null,
          content: [{ type: 'thinking', thinking: '', signature: 'x' }, { type: 'text', text: JSON.stringify(sorts(one.prompt) ? PARTS : STEPS) }],
          usage: usage.claude,
        })
      )
    }),
  )
  const generateContent = vi.fn(async ({ model, contents }: { model: string; contents: Array<{ parts: Array<{ text: string }> }> }) => {
    asked.push({ model, prompt: contents[0].parts[0].text, body: {} })
    return { text: JSON.stringify(sorts(contents[0].parts[0].text) ? PARTS : STEPS), usageMetadata: usage.gemini }
  })
  const createGemini = async () => ({ models: { generateContent } }) as unknown as GoogleGenAI
  return { asked, usage, claude, generateContent, opts: { ...KEYS, createGemini, budgetPauseMs: 1 } }
}
const KEYS = { geminiApiKey: 'gemini-key', anthropicApiKey: 'claude-key' }
const context = (db: FirebaseRestService) => ({ db, familyId: 'fam' })

describe('the second format test', () => {
  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('finds the pork tamales, however long their saved text is', () => {
    expect(findTamales(RECIPES)?.id).toBe('b')
    expect(findTamales(RECIPES.filter(({ id }) => id !== 'b'))?.id).toBe('a')
    expect(findTamales([recipe('x', 'Tamale Pie', { steps: [] }), recipe('d', 'Stew')])).toBeUndefined()
  })

  it('adds the state words once', () => {
    const lines = withStateWords({ ingredients: LINES, sourceText: 'x'.repeat(90_000) }, RECIPES[1])
    expect(lines.ingredients?.map((line) => line.original)).toEqual(['1 cup rice', '2 carrots, peeled and chopped', '1 tsp salt'])
    expect(lines.sourceText).toHaveLength(40_000)
    const said = { ...RECIPES[1], ingredients: [{ name: 'onion', amount: '1', original: '1 onion, Chopped', prep: 'chopped' }] }
    expect(withStateWords({ ingredients: said.ingredients }, said).ingredients?.[0].original).toBe('1 onion, Chopped')
  })

  it('gives every AI the same questions, and never writes to a recipe or the first round', async () => {
    const { db, written, test, saved } = fakeStore()
    const { asked, opts } = fakeAis()
    expect(await viewTest(context(db), KEYS)).toMatchObject({ body: { phase: 'new', isReady: true, runs: [] } })
    expect(written).toEqual([])
    const before = saved('format-item-r1')

    expect(await startTest(context(db), KEYS)).toMatchObject({ status: 200 })
    const keys = Object.keys(test().runs)
    expect(keys).toHaveLength(24)
    expect(keys.filter((key) => key.endsWith('-strong'))).toEqual(['tamales-strong', 'r4-strong', 'r5-strong'])
    for (const key of keys) expect(await runOne(context(db), key, opts)).toEqual({ status: 200, body: { status: 'done' } })

    const firstAsk = (model: string) => asked.filter((one) => one.model === model && one.prompt.includes('Title: Red Chile Pork Tamales') && sorts(one.prompt)).map((one) => one.prompt)
    const [prompt] = firstAsk('gemini-helium')
    expect(prompt).toContain('- 2 carrots, peeled and chopped')
    expect(new Set([...firstAsk('claude-haiku-5-5'), ...firstAsk('claude-sonnet-5-6'), prompt]).size).toBe(1)
    expect(saved('format-item-r1')).toEqual(before)
    expect(written.filter((path) => !/^model_tests\/format-(test-2|item-tamales|item-saved-prep|result-\S+)$/.test(path))).toEqual([])
    expect(written).not.toContain('model_tests/format-result-r1-strong')

    const file = (await readResults(context(db))).body as { recipes: object; savedPrep: unknown[]; runs: Array<Record<string, any>> }
    expect(Object.keys(file.recipes)).toHaveLength(7)
    expect(file.runs).toHaveLength(28)
    expect(file.runs.filter((run) => run.way === 'strong')).toHaveLength(7)
    expect(file.runs.every((run) => run.result)).toBe(true)
    const sonnet = file.runs.find((run) => run.key === 'tamales-sonnet')!
    expect(sonnet.result).toMatchObject({ asks: 2, left: [], model: 'claude-sonnet-5-6', thinking: 'low', outputTokens: 6000, cents: 8 })
    expect(file.savedPrep).toHaveLength(2)
    expect(JSON.stringify(file.savedPrep)).toContain('peeled and chopped')
    expect(JSON.stringify(file)).not.toContain('familyId')
  })

  it('asks Claude in the way its API wants', async () => {
    const { db } = fakeStore()
    const { asked, opts } = fakeAis()
    await startTest(context(db), KEYS)
    await runOne(context(db), 'r1-haiku-more', opts)
    const { body } = asked[0]
    expect(body).toMatchObject({ model: 'claude-haiku-5-5', max_tokens: 16_000, thinking: { type: 'adaptive' }, output_config: { effort: 'high' } })
    const { schema } = body.output_config.format
    expect(schema).toMatchObject({ type: 'object', additionalProperties: false, required: ['isIncomplete', 'parts'] })
    expect(schema.properties.parts.items.properties.items.items).toMatchObject({ type: 'object', additionalProperties: false })
    expect(JSON.stringify(schema)).not.toMatch(/propertyOrdering|nullable|"[A-Z]+"/)
    expect(body).not.toHaveProperty('temperature')
  })

  it('asks once more when an answer is cut off, and fails when Claude declines', async () => {
    const { db, saved } = fakeStore()
    const { asked, claude, opts } = fakeAis()
    await startTest(context(db), KEYS)
    const reply = (stop_reason: string, text: string) =>
      Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason, stop_sequence: null, content: text ? [{ type: 'text', text }] : [], usage: { input_tokens: 10, output_tokens: 10 } })
    claude.mockImplementationOnce(() => reply('max_tokens', '{"parts": ['))
    expect((await runOne(context(db), 'r1-sonnet', opts)).body).toEqual({ status: 'done' })
    expect(asked[1].body.messages.map((m: { role: string }) => m.role)).toEqual(['user', 'assistant', 'user'])
    expect(saved('format-result-r1-sonnet')).toMatchObject({ asks: 3 })

    claude.mockImplementation(() => reply('refusal', ''))
    expect((await runOne(context(db), 'r2-sonnet', opts)).body).toEqual({ status: 'failed' })
  })

  it('makes each one only once, also when two phones ask together', async () => {
    const { db } = fakeStore()
    const { asked, opts } = fakeAis()
    await startTest(context(db), KEYS)
    await Promise.all([runOne(context(db), 'r1-haiku', opts), runOne(context(db), 'r1-haiku', opts)])
    await runOne(context(db), 'r1-haiku', opts)
    expect(asked).toHaveLength(2)
  })

  it('keeps the limit even when every answer is as long as it can be', async () => {
    const { db, test } = fakeStore()
    const { claude, generateContent, opts } = fakeAis()
    await startTest(context(db), KEYS)
    claude.mockImplementation(() =>
      Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'x', stop_reason: 'max_tokens', stop_sequence: null, content: [{ type: 'text', text: 'no' }], usage: { input_tokens: 4_000, output_tokens: 16_000 } }),
    )
    generateContent.mockImplementation(async () => ({ text: 'no', usageMetadata: { promptTokenCount: 4_000, candidatesTokenCount: 9_000, thoughtsTokenCount: 0 } }))
    const keys = Object.keys(test().runs)
    let highest = 0
    for (let i = 0; i < keys.length; i += 3) {
      await Promise.all(keys.slice(i, i + 3).map((key) => runOne(context(db), key, opts)))
      highest = Math.max(highest, test().spentUsd)
    }
    expect(highest).toBeLessThanOrEqual(LIMIT_USD)
    expect(highest).toBeGreaterThan(LIMIT_USD / 2)
    expect(Object.values(test().runs).every((run) => (run as { status: string }).status === 'failed')).toBe(true)
  })

  it('has room for everything when answers are as long as in the first round', async () => {
    const { db, test } = fakeStore()
    const { usage, opts } = fakeAis()
    usage.claude = { input_tokens: 5_000, output_tokens: 3_800 }
    await startTest(context(db), KEYS)
    const queue = Object.keys(test().runs)
    const worker = async () => {
      for (let key = queue.shift(); key; key = queue.shift()) await runOne(context(db), key, opts)
    }
    await Promise.all([worker(), worker(), worker()])
    expect(Object.values(test().runs).every((run) => (run as { status: string }).status === 'done')).toBe(true)
    expect(test().spentUsd).toBeLessThan(LIMIT_USD)
  })

  it('gives money back for a question the server refused, and keeps it for one that got lost', async () => {
    const { db, test } = fakeStore()
    const { claude, generateContent, opts } = fakeAis()
    await startTest(context(db), KEYS)
    claude.mockImplementation(() => Response.json({ type: 'error', error: { type: 'authentication_error', message: 'bad key' } }, { status: 401 }))
    expect((await runOne(context(db), 'r1-sonnet', opts)).body).toEqual({ status: 'waiting' })
    expect(test().spentUsd).toBeCloseTo(0, 6)
    await runOne(context(db), 'r1-sonnet', opts)
    expect((await runOne(context(db), 'r1-sonnet', opts)).body).toEqual({ status: 'failed' })

    generateContent.mockRejectedValue(new Error('This operation was aborted'))
    expect((await runOne(context(db), 'r4-strong', opts)).body).toEqual({ status: 'failed' })
    expect(test().spentUsd).toBeGreaterThan(0.05)
  })

  it('waits for both keys, the first round and the tamales', async () => {
    const { db, written } = fakeStore()
    const noKey = { ...KEYS, anthropicApiKey: '' }
    expect(await viewTest(context(db), noKey)).toMatchObject({ body: { isReady: false } })
    expect(await startTest(context(db), noKey)).toMatchObject({ status: 503 })
    expect(await runOne(context(db), 'r1-haiku', noKey)).toMatchObject({ status: 503 })
    expect(await startTest(context(fakeStore(RECIPES, false).db), KEYS)).toMatchObject({ status: 400 })
    expect(await startTest(context(fakeStore([recipe('d', 'Stew')]).db), KEYS)).toMatchObject({ status: 400 })
    expect(written).toEqual([])
  })

  it('is closed to other families and unknown recipes', async () => {
    const { db } = fakeStore()
    const { opts } = fakeAis()
    const other = { db, familyId: 'other' }
    expect(await startTest(other, KEYS)).toMatchObject({ status: 400 })
    expect(await runOne(context(db), 'r1-haiku', opts)).toMatchObject({ status: 404 })
    await startTest(context(db), KEYS)
    expect(await runOne(other, 'r1-haiku', opts)).toMatchObject({ status: 403 })
    expect(await readResults(other)).toMatchObject({ status: 403 })
    expect(await startTest(other, KEYS)).toMatchObject({ status: 403 })
    expect(await runOne(context(db), 'constructor', opts)).toMatchObject({ status: 404 })
  })
})
