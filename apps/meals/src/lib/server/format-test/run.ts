import type { Content, GoogleGenAI } from '@google/genai'
import {
  createGeminiClient,
  formatForCooking,
  readGeminiCall,
  toCookingLayout,
  type CookingLayout,
  type FormatResult,
  type NormalizeRecipeInput,
  type RecipeDoc,
} from '@emilio/culinary'
import type { FormatTestView } from '$lib/format-test/types'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import { NORMALIZE_TIMEOUT_MS, buildFormattingInput, clampCookingLayout } from '../normalize-recipe'
import { EXPECTED_USD, LIMIT_USD, RUN_STOP_USD, costOf, mostOneAnswerCosts, mostOneRunCosts } from './cost'
import { MADE_UP } from './made-up'
import { TAMALE_FIELDS, findTamales } from './tamales'

const COLLECTION = 'model_tests'
const TEST_ID = 'live-format-test'
const TAMALES = 'tamales'
/** A phone that was closed halfway leaves its runs behind. After this they can be started again. */
const STALE_RUN_MS = NORMALIZE_TIMEOUT_MS + 25_000
const MAX_TRIES = 3
const MAX_WRITE_ATTEMPTS = 12

type Input = NormalizeRecipeInput & { knownMinutes?: number }

interface StoredRun {
  status: 'waiting' | 'running' | 'done' | 'failed'
  tries: number
  startedAt?: string
}

interface StoredTest {
  runs: Record<string, StoredRun>
  spentUsd: number
  /** Titles that looked like the tamales, the one used first. */
  tamales: string[]
}

/** One question to the AI, word for word what came back, and what the checks had sent it back for. */
interface Asked {
  sentBack?: string
  answer?: string
  error?: string
  seconds: number
  inputTokens: number
  outputTokens: number
}

interface StoredResult extends Partial<FormatResult> {
  layout?: CookingLayout
  asked: Asked[]
  seconds: number
  cents: number
  error?: string
}

export interface Context {
  db: FirebaseRestService
  familyId: string
  now?: () => Date
}
type Answer<T> = { status: 200; body: T } | { status: 403 | 404 | 503; body: { error: string } }
const refuse = (status: 403 | 404 | 503, error: string) => ({ status, body: { error } }) as const

const itemId = (key: string) => `live-format-item-${key}`
const resultId = (key: string) => `live-format-result-${key}`
const seconds = (since: number) => Math.round((Date.now() - since) / 100) / 10

async function readTest({ db, familyId }: Context) {
  const found = await db.getDocumentWithVersion<{
    familyId?: string
    json?: string
  }>(COLLECTION, TEST_ID)
  if (!found?.data.json) return null
  if (found.data.familyId !== familyId) return 'other-family' as const
  return {
    test: JSON.parse(found.data.json) as StoredTest,
    version: found.updateTime,
  }
}

/** Changes the test as it is now. When two answers arrive at once, the second reads it again. */
async function changeTest<T>(context: Context, change: (test: StoredTest) => { save: boolean; result: T }): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const found = await readTest(context)
    if (!found || found === 'other-family') throw new Error('The format test has not been started')
    const { save, result } = change(found.test)
    if (!save) return result
    try {
      await context.db.updateDocumentIfUnchanged(
        COLLECTION,
        TEST_ID,
        { json: JSON.stringify(found.test) },
        found.version,
      )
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
  if (!found)
    return {
      status: 200,
      body: { phase: 'new', expectedCents, hasTamales: true, runs: [] },
    }
  const now = (context.now ?? (() => new Date()))()
  const runs = Object.entries(found.test.runs).map(([key, run]) => ({
    key,
    status: isStale(run, now) ? ('waiting' as const) : run.status,
  }))
  return {
    status: 200,
    body: {
      phase: 'started',
      expectedCents,
      hasTamales: TAMALES in found.test.runs,
      runs,
    },
  }
}

export async function startTest(context: Context): Promise<Answer<{ started: true }>> {
  const { db, familyId } = context
  const existing = await readTest(context)
  if (existing === 'other-family') return refuse(403, 'This test belongs to another family.')
  if (existing) return { status: 200, body: { started: true } }

  const all = await db.runQuery<RecipeDoc>(
    'recipes',
    { field: 'familyId', op: 'EQUAL', value: familyId },
    { select: [...TAMALE_FIELDS] },
  )
  const found = findTamales(all)
  // The whole recipe, so the AI reads exactly what it would read in the app.
  const tamales = found[0] && (await db.getDocument<RecipeDoc>('recipes', found[0].id))
  const { input } = tamales ? buildFormattingInput(tamales) : { input: null }
  const items: Array<{ key: string; input: Input }> = [...(input ? [{ key: TAMALES, input }] : []), ...MADE_UP]

  await Promise.all(
    items.map(({ key, input }) =>
      db.setDocument(COLLECTION, itemId(key), {
        familyId,
        json: JSON.stringify(input),
      }),
    ),
  )
  const test: StoredTest = {
    runs: Object.fromEntries(items.map(({ key }): [string, StoredRun] => [key, { status: 'waiting', tries: 0 }])),
    spentUsd: 0,
    tamales: found.map(({ title }) => title),
  }
  await db.setDocument(COLLECTION, TEST_ID, {
    familyId,
    json: JSON.stringify(test),
  })
  return { status: 200, body: { started: true } }
}

/** The same AI, with everything it is sent back for and answers written down. */
function writeDown(gemini: GoogleGenAI, asked: Asked[]): GoogleGenAI {
  const generateContent: GoogleGenAI['models']['generateContent'] = async (request) => {
    if (costOf(asked) > RUN_STOP_USD) throw new Error('This recipe cost too much, so the test stopped it')
    const contents = request.contents as Content[]
    const sentBack = contents.length > 1 ? contents.at(-1)?.parts?.[0]?.text : undefined
    const started = Date.now()
    const note = (rest: Omit<Asked, 'seconds' | 'sentBack'>) =>
      asked.push({
        ...(sentBack ? { sentBack } : {}),
        seconds: seconds(started),
        ...rest,
      })
    try {
      const response = await gemini.models.generateContent(request)
      const { text, inputTokens, outputTokens } = readGeminiCall(response)
      note({ answer: text, inputTokens, outputTokens })
      return response
    } catch (err) {
      note({
        error: String(err).slice(0, 300),
        inputTokens: 0,
        outputTokens: 0,
      })
      throw err
    }
  }
  return { models: { generateContent } } as unknown as GoogleGenAI
}

export async function runOne(
  context: Context,
  key: string,
  opts: {
    geminiApiKey: string
    createGemini?: (key: string) => Promise<GoogleGenAI>
    timeoutMs?: number
  },
): Promise<Answer<{ status: StoredRun['status'] }>> {
  const { db, familyId, now = () => new Date() } = context
  if (!opts.geminiApiKey) return refuse(503, 'The AI is not set up on the server.')
  const found = await readTest(context)
  if (!found) return refuse(404, 'The test has not been started.')
  if (found === 'other-family') return refuse(403, 'This test belongs to another family.')
  const isKnown = Object.hasOwn(found.test.runs, key)
  const stored = isKnown && (await db.getDocument<{ json?: string }>(COLLECTION, itemId(key)))
  if (!stored || !stored.json) return refuse(404, 'That recipe is not in the test.')
  const reserved = mostOneRunCosts(stored.json.length)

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
    test.runs[key] = {
      status: 'running',
      tries: run.tries + 1,
      startedAt: now().toISOString(),
    }
    return { save: true, result: 'mine' }
  })
  if (claim !== 'mine') return { status: 200, body: { status: claim } }

  const { knownMinutes, ...input } = JSON.parse(stored.json) as Input
  const asked: Asked[] = []
  const started = Date.now()
  let result: Partial<FormatResult> & {
    layout?: CookingLayout
    error?: string
  } = {}
  let isGoogleError = false
  try {
    const gemini = await (opts.createGemini ?? createGeminiClient)(opts.geminiApiKey)
    const made = await formatForCooking(writeDown(gemini, asked), input, {
      timeoutMs: opts.timeoutMs ?? NORMALIZE_TIMEOUT_MS,
    })
    const layout = clampCookingLayout(
      toCookingLayout(made.format, {
        servings: input.servings,
        minutes: knownMinutes,
      }),
    )
    result = { ...made, layout }
  } catch (err) {
    console.error(`[format-test] failed on ${key}:`, err)
    isGoogleError = Boolean(err && typeof err === 'object' && 'status' in err)
    result = {
      error: (err instanceof Error ? err.message : String(err)).slice(0, 300),
    }
  }
  // An answer that never came back may still be billed, so it counts as the most it can be.
  const lost = asked.filter(({ error }) => error && !isGoogleError).length
  const costUsd = costOf(asked) + lost * mostOneAnswerCosts(stored.json.length)
  const kept: StoredResult = {
    ...result,
    asked,
    seconds: seconds(started),
    cents: Math.round(costOf(asked) * 10_000) / 100,
  }
  await db.setDocument(COLLECTION, resultId(key), {
    familyId,
    json: JSON.stringify(kept),
  })
  const status = await changeTest(context, (test) => {
    const run = test.runs[key]
    test.spentUsd += costUsd - reserved
    // Only a busy Google is worth another try. Any other failure is something the test should show.
    run.status = !result.error ? 'done' : isGoogleError && run.tries < MAX_TRIES ? 'waiting' : 'failed'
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
  const { runs, spentUsd, tamales } = found.test
  return {
    status: 200,
    body: {
      about: 'Our Table: test of the live cooking format',
      spentCents: Math.round(spentUsd * 10_000) / 100,
      tamales,
      runs: await Promise.all(
        Object.entries(runs).map(async ([key, { status, tries }]) => {
          const [input, result] = await Promise.all([read(itemId(key)), read(resultId(key))])
          return {
            key,
            status,
            tries,
            right: MADE_UP.find((recipe) => recipe.key === key)?.right,
            input,
            result,
          }
        }),
      ),
    },
  }
}
