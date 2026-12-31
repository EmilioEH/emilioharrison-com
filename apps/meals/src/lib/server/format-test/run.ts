import type Anthropic from '@anthropic-ai/sdk'
import type { GoogleGenAI } from '@google/genai'
import {
  askGemini,
  createGeminiClient,
  formatForCooking,
  type AskAi,
  type FormatResult,
  type GeminiCallReport,
  type RecipeDoc,
} from '@emilio/culinary'
import type { FormatTestView } from '$lib/format-test/types'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { PICK_FIELDS } from '../model-test/pick'
import { buildFormattingInput } from '../normalize-recipe'
import { askClaude, createClaudeClient } from './claude'
import { EXPECTED_USD, LIMIT_USD, TESTED, WAYS, costOf, mostItCanCost, type Way } from './models'
import { findTamales, withStateWords } from './recipes'

const COLLECTION = 'model_tests'
const FIRST_TEST_ID = 'format-test'
const TEST_ID = 'format-test-2'
const PREP_ID = 'format-item-saved-prep'
const TAMALES = 'tamales'
const RUN_TIMEOUT_MS = 240_000
/** A phone that was closed halfway leaves its runs behind. After this they can be started again. */
const STALE_RUN_MS = 280_000
/** How long to wait for another run to give back money it set aside. */
const BUDGET_PAUSE_MS = 3_000
const MAX_TRIES = 3
const MAX_WRITE_ATTEMPTS = 12

interface StoredRun {
  item: string
  way: Way
  status: 'waiting' | 'running' | 'done' | 'failed'
  tries: number
  startedAt?: string
  /** Set aside for the question this run is asking right now. */
  heldUsd?: number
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
export interface Keys {
  geminiApiKey: string
  anthropicApiKey: string
}
type Answer<T> = { status: 200; body: T } | { status: 400 | 403 | 404 | 503; body: { error: string } }
const refuse = (status: 400 | 403 | 404 | 503, error: string) => ({ status, body: { error } }) as const

const itemId = (item: string) => `format-item-${item}`
const resultId = (key: string) => `format-result-${key}`

async function readTest({ db, familyId }: Context, id = TEST_ID) {
  const found = await db.getDocumentWithVersion<{ familyId?: string; json?: string }>(COLLECTION, id)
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

export async function viewTest(context: Context, keys: Keys): Promise<Answer<FormatTestView>> {
  const found = await readTest(context)
  const about = {
    expectedCents: Math.round(EXPECTED_USD * 100),
    isReady: Boolean(keys.geminiApiKey && keys.anthropicApiKey),
  }
  if (found === 'other-family') return refuse(403, 'This test belongs to another family.')
  if (!found) return { status: 200, body: { phase: 'new', ...about, runs: [] } }
  const now = (context.now ?? (() => new Date()))()
  const runs = Object.entries(found.test.runs).map(([key, run]) => ({
    key,
    status: isStale(run, now) ? ('waiting' as const) : run.status,
  }))
  return { status: 200, body: { phase: 'started', ...about, runs } }
}

/** The first round's recipes, word for word, and which of them the Gemini already did. */
async function readFirstRound(context: Context) {
  const found = await readTest(context, FIRST_TEST_ID)
  if (!found || found === 'other-family') return null
  const items = [...new Set(Object.values(found.test.runs).map((run) => run.item))]
  const isDone = (item: string) => found.test.runs[`${item}-strong`]?.status === 'done'
  return { items, done: items.filter(isDone) }
}

export async function startTest(context: Context, keys: Keys): Promise<Answer<{ started: true }>> {
  const { db, familyId } = context
  const existing = await readTest(context)
  if (existing === 'other-family') return refuse(403, 'This test belongs to another family.')
  if (existing) return { status: 200, body: { started: true } }
  if (!keys.geminiApiKey || !keys.anthropicApiKey) return refuse(503, 'A key is still missing on the server.')

  const first = await readFirstRound(context)
  if (!first) return refuse(400, 'The first test is not there, so there is nothing to compare with.')
  const all = await db.runQuery<RecipeDoc>(
    'recipes',
    { field: 'familyId', op: 'EQUAL', value: familyId },
    { select: [...PICK_FIELDS, 'servings', 'cookingLayout'] },
  )
  const tamales = findTamales(all)
  const input = tamales && buildFormattingInput(tamales).input
  if (!tamales || !input) return refuse(400, 'Your tamales were not found, so the test has not started.')

  const inputs = await Promise.all(first.items.map((item) => db.getDocument<{ json?: string }>(COLLECTION, itemId(item))))
  const titles = new Set(inputs.map((doc) => (JSON.parse(doc?.json ?? '{}') as { title?: string }).title))
  // Shows whether words like "chopped" are saved at all, which the first round could not tell.
  const savedPrep = all
    .filter((recipe) => recipe === tamales || titles.has(recipe.title?.trim()))
    .map(({ title, ingredients }) => ({
      title,
      ingredients: (ingredients ?? []).map(({ name, original, prep }) => ({ name, original, prep })),
    }))
  await Promise.all([
    db.setDocument(COLLECTION, itemId(TAMALES), { familyId, json: JSON.stringify(withStateWords(input, tamales)) }),
    db.setDocument(COLLECTION, PREP_ID, { familyId, json: JSON.stringify(savedPrep) }),
  ])

  // Cheapest first. Sonnet goes before the extra round, because it is what the family asked about.
  const order: Way[] = ['haiku', 'strong', 'sonnet', 'haiku-more']
  const runs = Object.fromEntries(
    order.flatMap((way) =>
      [TAMALES, ...first.items]
        .filter((item) => way !== 'strong' || !first.done.includes(item))
        .map((item): [string, StoredRun] => [`${item}-${way}`, { item, way, status: 'waiting', tries: 0 }]),
    ),
  )
  await db.setDocument(COLLECTION, TEST_ID, { familyId, json: JSON.stringify({ runs, spentUsd: 0 } satisfies StoredTest) })
  return { status: 200, body: { started: true } }
}

class OutOfBudgetError extends Error {}
const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    signal.throwIfAborted()
    const timer = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)), { once: true })
  })

export interface RunOptions extends Keys {
  createGemini?: (key: string) => Promise<GoogleGenAI>
  createClaude?: (key: string, onTry: () => void) => Promise<Anthropic>
  timeoutMs?: number
  budgetPauseMs?: number
}

export async function runOne(
  context: Context,
  key: string,
  opts: RunOptions,
): Promise<Answer<{ status: StoredRun['status'] }>> {
  const { db, familyId, now = () => new Date() } = context
  if (!opts.geminiApiKey || !opts.anthropicApiKey) return refuse(503, 'A key is still missing on the server.')
  const found = await readTest(context)
  if (!found) return refuse(404, 'The test has not been started.')
  if (found === 'other-family') return refuse(403, 'This test belongs to another family.')
  const known = Object.hasOwn(found.test.runs, key) ? found.test.runs[key] : undefined
  const stored = known && (await db.getDocument<{ json?: string }>(COLLECTION, itemId(known.item)))
  if (!known || !stored?.json) return refuse(404, 'That recipe is not in the test.')
  const { way } = known

  const claim = await changeTest(context, (test): { save: boolean; result: StoredRun['status'] | 'mine' } => {
    const run = test.runs[key]
    if (run.status !== 'waiting' && !isStale(run, now())) return { save: false, result: run.status }
    if (run.tries >= MAX_TRIES) {
      run.status = 'failed'
      return { save: true, result: 'failed' }
    }
    // Whatever an earlier try had set aside stays spent, because its answer may still be billed.
    test.runs[key] = { item: run.item, way, status: 'running', tries: run.tries + 1, startedAt: now().toISOString() }
    return { save: true, result: 'mine' }
  })
  if (claim !== 'mine') return { status: 200, body: { status: claim } }

  const calls: GeminiCallReport[] = []
  let seconds = 0
  let costUsd = 0
  let askedAt = Date.now()
  const onTry = () => void (askedAt = Date.now())

  /** Sets the money aside before a question goes out, so the limit holds even if every answer is long. */
  const withinBudget =
    (ask: AskAi): AskAi =>
    async (turns, schema, signal) => {
      const held = mostItCanCost(way, JSON.stringify([turns, schema]).length)
      for (;;) {
        const isHeld = await changeTest(context, (test): { save: boolean; result: 'held' | 'busy' | 'out' } => {
          if (test.spentUsd + held <= LIMIT_USD) {
            test.spentUsd += held
            test.runs[key].heldUsd = held
            return { save: true, result: 'held' }
          }
          const isBusy = Object.values(test.runs).some((run) => run.heldUsd && run.status === 'running' && !isStale(run, now()))
          return { save: false, result: isBusy ? 'busy' : 'out' }
        })
        if (isHeld === 'held') break
        if (isHeld === 'out') throw new OutOfBudgetError('The spending limit was reached')
        await pause(opts.budgetPauseMs ?? BUDGET_PAUSE_MS, signal)
      }
      const before = calls.length
      let isBillKnown = false
      onTry()
      try {
        return await ask(turns, schema, signal)
      } catch (err) {
        // A refusal by the server itself is not billed.
        isBillKnown = Boolean(err && typeof err === 'object' && 'status' in err && typeof err.status === 'number')
        throw err
      } finally {
        seconds += (Date.now() - askedAt) / 1000
        const call = calls.at(before)
        const cost = call ? costOf(way, call.inputTokens, call.outputTokens) : isBillKnown ? 0 : held
        costUsd += cost
        await changeTest(context, (test) => {
          test.spentUsd += cost - held
          delete test.runs[key].heldUsd
          return { save: true, result: null }
        })
      }
    }

  const tested = TESTED[way]
  const onCall = (call: GeminiCallReport) => void calls.push(call)
  let result: Partial<FormatResult> & { error?: string } = {}
  let canTryAgain = false
  try {
    const ask =
      tested.company === 'google'
        ? askGemini(await (opts.createGemini ?? createGeminiClient)(opts.geminiApiKey), tested.settings, onCall)
        : askClaude(await (opts.createClaude ?? createClaudeClient)(opts.anthropicApiKey, onTry), tested.settings, onCall)
    result = await formatForCooking(withinBudget(ask), JSON.parse(stored.json), {
      timeoutMs: opts.timeoutMs ?? RUN_TIMEOUT_MS,
    })
  } catch (err) {
    console.error(`[format-test] ${tested.settings.model} failed on ${key}:`, err)
    canTryAgain = Boolean(err && typeof err === 'object' && 'status' in err && typeof err.status === 'number')
    result = { error: (err instanceof Error ? err.message : String(err)).slice(0, 300) }
  }
  const kept: StoredResult = {
    ...result,
    seconds: Math.round(seconds * 10) / 10,
    cents: Math.round(costUsd * 10_000) / 100,
    model: tested.settings.model,
    thinking: tested.company === 'google' ? String(tested.settings.thinkingConfig.thinkingLevel) : tested.settings.effort,
    outputTokens: calls.reduce((sum, call) => sum + call.outputTokens, 0),
  }
  await db.setDocument(COLLECTION, resultId(key), { familyId, json: JSON.stringify(kept) })
  const status = await changeTest(context, (test) => {
    const run = test.runs[key]
    run.status = !result.error ? 'done' : canTryAgain && run.tries < MAX_TRIES ? 'waiting' : 'failed'
    return { save: true, result: run.status }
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
  // What the Gemini made in the first round goes in the same file.
  const earlier = items.filter((item) => !runs[`${item}-strong`]).map((item) => ({ key: `${item}-strong`, item, way: 'strong', round: 1 }))
  const now = Object.entries(runs).map(([key, { item, way, status, tries }]) => ({ key, item, way, round: 2, status, tries }))
  const all = [...earlier, ...now]
  const [recipes, results, savedPrep] = await Promise.all([
    Promise.all(items.map((item) => read(itemId(item)))),
    Promise.all(all.map(({ key }) => read(resultId(key)))),
    read(PREP_ID),
  ])
  return {
    status: 200,
    body: {
      about: 'Our Table: second test of the new cooking format',
      ways: WAYS,
      spentCents: Math.round(spentUsd * 10_000) / 100,
      recipes: Object.fromEntries(items.map((item, i) => [item, recipes[i]])),
      savedPrep,
      runs: all.map((run, i) => ({ ...run, result: results[i] })),
    },
  }
}
