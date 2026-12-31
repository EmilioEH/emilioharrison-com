import type { GoogleGenAI } from '@google/genai'
import {
  createGeminiClient,
  formatForCooking,
  type FormatResult,
  type GeminiCallReport,
  type NormalizeRecipeInput,
  type RecipeDoc,
} from '@emilio/culinary'
import type { FormatTestView } from '$lib/format-test/types'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { PICK_FIELDS } from '../model-test/pick'
import { buildFormattingInput } from '../normalize-recipe'
import { EXPECTED_USD, LIMIT_USD, TESTED, WAYS, costOf, mostItCanCost, type Way } from './models'
import { MADE_UP, pickRecipes } from './recipes'

const COLLECTION = 'model_tests'
const TEST_ID = 'format-test'
const RUN_TIMEOUT_MS = 100_000
/** A phone that was closed halfway leaves its runs behind. After this they can be started again. */
const STALE_RUN_MS = 130_000
const MAX_TRIES = 2
const MAX_WRITE_ATTEMPTS = 12

interface StoredRun {
  item: string
  way: Way
  status: 'waiting' | 'running' | 'done' | 'failed'
  tries: number
  startedAt?: string
  /** Set aside for this run while it is going. */
  reservedUsd?: number
}

interface StoredTest {
  runs: Record<string, StoredRun>
  spentUsd: number
}

interface StoredResult extends Partial<FormatResult> {
  seconds: number
  cents: number
  model: string
  thinking: string
  outputTokens: number
  error?: string
}

export interface Context {
  db: FirebaseRestService
  familyId: string
  now?: () => Date
}
type Answer<T> = { status: 200; body: T } | { status: 400 | 403 | 404 | 503; body: { error: string } }
const refuse = (status: 400 | 403 | 404 | 503, error: string) => ({ status, body: { error } }) as const

const itemId = (item: string) => `format-item-${item}`
const resultId = (key: string) => `format-result-${key}`

async function readTest({ db, familyId }: Context) {
  const found = await db.getDocumentWithVersion<{ familyId?: string; json?: string }>(COLLECTION, TEST_ID)
  if (!found?.data.json) return null
  if (found.data.familyId !== familyId) return 'other-family' as const
  return { test: JSON.parse(found.data.json) as StoredTest, version: found.updateTime }
}

/** Changes the test as it is now. When two answers arrive at once, the second reads it again. */
async function changeTest<T>(context: Context, change: (test: StoredTest) => { save: boolean; result: T }): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const found = await readTest(context)
    if (!found || found === 'other-family') throw new Error('The format test has not been started')
    const { save, result } = change(found.test)
    if (!save) return result
    try {
      await context.db.updateDocumentIfUnchanged(COLLECTION, TEST_ID, { json: JSON.stringify(found.test) }, found.version)
      return result
    } catch (err) {
      if (!(err instanceof FirestoreVersionConflictError) || attempt >= MAX_WRITE_ATTEMPTS) throw err
      await new Promise((resolve) => setTimeout(resolve, 20 + Math.random() * 120))
    }
  }
}

const isStale = (run: StoredRun, now: Date) =>
  run.status === 'running' && now.getTime() - Date.parse(run.startedAt ?? '') >= STALE_RUN_MS

export async function viewTest(context: Context): Promise<Answer<FormatTestView>> {
  const found = await readTest(context)
  const expectedCents = Math.round(EXPECTED_USD * 100)
  if (found === 'other-family') return refuse(403, 'This test belongs to another family.')
  if (!found) return { status: 200, body: { phase: 'new', expectedCents, runs: [] } }
  const now = (context.now ?? (() => new Date()))()
  const runs = Object.entries(found.test.runs).map(([key, run]) => ({
    key,
    status: isStale(run, now) ? ('waiting' as const) : run.status,
  }))
  return { status: 200, body: { phase: 'started', expectedCents, runs } }
}

export async function startTest(context: Context): Promise<Answer<{ started: true }>> {
  const { db, familyId } = context
  const existing = await readTest(context)
  if (existing === 'other-family') return refuse(403, 'This test belongs to another family.')
  if (existing) return { status: 200, body: { started: true } }

  const all = await db.runQuery<RecipeDoc>(
    'recipes',
    { field: 'familyId', op: 'EQUAL', value: familyId },
    { select: [...PICK_FIELDS, 'servings', 'cookingLayout'] },
  )
  const items: Array<{ key: string; input: NormalizeRecipeInput; ways: readonly Way[] }> = []
  for (const { recipe, withStrong } of pickRecipes(all)) {
    const { input } = buildFormattingInput(recipe)
    if (input) items.push({ key: `r${items.length + 1}`, input, ways: withStrong ? WAYS : ['lite', 'lite-thinking'] })
  }
  if (items.length === 0) return refuse(400, 'There are no recipes to test yet.')
  items.push({ key: 'made-up', input: MADE_UP, ways: WAYS })

  await Promise.all(
    items.map(({ key, input }) => db.setDocument(COLLECTION, itemId(key), { familyId, json: JSON.stringify(input) })),
  )
  // What the app uses today comes first. The strong AI needs the most room under the limit, so it
  // goes before the last round of cheap ones.
  const order: Way[] = ['lite', 'strong', 'lite-thinking']
  const runs = Object.fromEntries(
    order.flatMap((way) =>
      items
        .filter(({ ways }) => ways.includes(way))
        .map(({ key }): [string, StoredRun] => [`${key}-${way}`, { item: key, way, status: 'waiting', tries: 0 }]),
    ),
  )
  const test: StoredTest = { runs, spentUsd: 0 }
  await db.setDocument(COLLECTION, TEST_ID, { familyId, json: JSON.stringify(test) })
  return { status: 200, body: { started: true } }
}

export async function runOne(
  context: Context,
  key: string,
  opts: { geminiApiKey: string; createGemini?: (key: string) => Promise<GoogleGenAI>; timeoutMs?: number },
): Promise<Answer<{ status: StoredRun['status'] }>> {
  const { db, familyId, now = () => new Date() } = context
  if (!opts.geminiApiKey) return refuse(503, 'The AI is not set up on the server.')
  const found = await readTest(context)
  if (!found) return refuse(404, 'The test has not been started.')
  if (found === 'other-family') return refuse(403, 'This test belongs to another family.')
  const known = Object.hasOwn(found.test.runs, key) ? found.test.runs[key] : undefined
  const stored = known && (await db.getDocument<{ json?: string }>(COLLECTION, itemId(known.item)))
  if (!known || !stored?.json) return refuse(404, 'That recipe is not in the test.')
  const input = JSON.parse(stored.json) as NormalizeRecipeInput
  const { way } = known
  const reserved = mostItCanCost(way, stored.json.length)

  const claim = await changeTest(context, (test): { save: boolean; result: StoredRun['status'] | 'mine' } => {
    const run = test.runs[key]
    if (run.status !== 'waiting' && !isStale(run, now())) return { save: false, result: run.status }
    if (run.tries >= MAX_TRIES) {
      run.status = 'failed'
      return { save: true, result: 'failed' }
    }
    if (test.spentUsd + reserved > LIMIT_USD) {
      // Runs that are going have more set aside than they will cost, so wait for those first.
      const isBusy = Object.values(test.runs).some((other) => other.status === 'running' && !isStale(other, now()))
      if (isBusy) return { save: false, result: 'waiting' }
      run.status = 'failed'
      return { save: true, result: 'failed' }
    }
    test.spentUsd += reserved
    test.runs[key] = { ...run, status: 'running', tries: run.tries + 1, startedAt: now().toISOString(), reservedUsd: reserved }
    return { save: true, result: 'mine' }
  })
  if (claim !== 'mine') return { status: 200, body: { status: claim } }

  const calls: GeminiCallReport[] = []
  const { settings } = TESTED[way]
  const started = Date.now()
  let result: Partial<FormatResult> & { error?: string } = {}
  let isGoogleError = false
  try {
    const gemini = await (opts.createGemini ?? createGeminiClient)(opts.geminiApiKey)
    result = await formatForCooking(gemini, input, {
      timeoutMs: opts.timeoutMs ?? RUN_TIMEOUT_MS,
      settings,
      onCall: (call) => void calls.push(call),
    })
  } catch (err) {
    console.error(`[format-test] ${settings.model} failed on ${key}:`, err)
    isGoogleError = Boolean(err && typeof err === 'object' && 'status' in err)
    result = { error: (err instanceof Error ? err.message : String(err)).slice(0, 300) }
  }
  const costUsd = costOf(way, calls)
  const kept: StoredResult = {
    ...result,
    seconds: Math.round((Date.now() - started) / 100) / 10,
    cents: Math.round(costUsd * 10_000) / 100,
    model: settings.model,
    thinking: String(settings.thinkingConfig.thinkingLevel),
    outputTokens: calls.reduce((sum, call) => sum + call.outputTokens, 0),
  }
  await db.setDocument(COLLECTION, resultId(key), { familyId, json: JSON.stringify(kept) })
  const status = await changeTest(context, (test) => {
    const run = test.runs[key]
    // An answer that never came back may still be billed, so its share of the limit stays used up.
    const isBillKnown = !result.error || isGoogleError || !/timed out|abort/i.test(result.error)
    if (isBillKnown) test.spentUsd += costUsd - reserved
    const next: StoredRun['status'] = !result.error ? 'done' : isGoogleError && run.tries < MAX_TRIES ? 'waiting' : 'failed'
    run.status = next
    return { save: true, result: next }
  })
  return { status: 200, body: { status } }
}

/** Everything the test made, as one file to send to Claude. */
export async function readResults(context: Context): Promise<Answer<unknown>> {
  const found = await readTest(context)
  if (!found) return refuse(404, 'The test has not been started.')
  if (found === 'other-family') return refuse(403, 'This test belongs to another family.')
  const read = async (id: string) => {
    const doc = await context.db.getDocument<{ json?: string }>(COLLECTION, id)
    return doc?.json ? (JSON.parse(doc.json) as unknown) : null
  }
  const { runs, spentUsd } = found.test
  const items = [...new Set(Object.values(runs).map((run) => run.item))]
  const [recipes, results] = await Promise.all([
    Promise.all(items.map((item) => read(itemId(item)))),
    Promise.all(Object.keys(runs).map((key) => read(resultId(key)))),
  ])
  return {
    status: 200,
    body: {
      about: 'Our Table: test of the new cooking format',
      spentCents: Math.round(spentUsd * 10_000) / 100,
      recipes: Object.fromEntries(items.map((item, i) => [item, recipes[i]])),
      runs: Object.entries(runs).map(([key, { item, way, status, tries }], i) => ({
        key, item, way, status, tries, result: results[i],
      })),
    },
  }
}
