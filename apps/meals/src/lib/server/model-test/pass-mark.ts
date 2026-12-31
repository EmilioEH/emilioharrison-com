import type {
  FailureKind,
  MarkLine,
  ModelReport,
  ModelRole,
  Problem,
  ProblemKind,
  TestItemKind,
} from '$lib/model-test/types'

/**
 * The pass mark. It was written, and committed, before any model had been run, so the numbers
 * can't be fitted to the results. Change it only for a new test, never after looking at one.
 */
export const PASS_MARK = {
  /** The app stops waiting after 25 seconds (NORMALIZE_TIMEOUT_MS), so a slower answer is an error. */
  maxSeconds: 25,
  maxCentsPerRecipe: 2,
  /** The stronger model costs about three times as much, so it has to win by this many picks. */
  extraPicksForStrong: 2,
} as const

export const PASS_MARK_TEXT = [
  'Every recipe comes out, and within 25 seconds.',
  'On the two recipes with an answer key: no ingredient, amount, time or step is missing, wrong or made up.',
  "On your own recipes: no more possible mistakes than today's AI.",
  "You turn it down no more often than today's AI.",
  'It costs 2 cents or less per recipe.',
]

/** Problems that could spoil a dinner. The rest are about style. */
const SERIOUS: ReadonlySet<ProblemKind> = new Set([
  'missing',
  'amount',
  'added',
  'time-lost',
  'time-added',
  'step-lost',
  'step-order',
  'step-added',
  'list-lost',
])

export interface ScoredRun {
  role: ModelRole
  itemKey: string
  kind: TestItemKind
  seconds: number | null
  costUsd: number
  failure?: FailureKind
  problems: Problem[]
}

export interface ScoredVote {
  itemKey: string
  best: ModelRole | 'same'
  no: ModelRole[]
}

export const isSerious = (problem: Problem) => SERIOUS.has(problem.kind)

function median(values: number[]): number | null {
  if (values.length === 0) return null
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

const NAMES: Record<ModelRole, string> = {
  today: 'Gemini 3.1 Flash-Lite',
  next: 'Gemini 3.5 Flash-Lite',
  strong: 'Gemini Helium',
}

interface Tally {
  runs: ScoredRun[]
  failed: number
  serious: (kind: TestItemKind) => number
  no: number
  picked: number
}

function tally(role: ModelRole, allRuns: ScoredRun[], votes: ScoredVote[]): Tally {
  const runs = allRuns.filter((run) => run.role === role)
  return {
    runs,
    failed: runs.filter((run) => run.failure || (run.seconds ?? 0) > PASS_MARK.maxSeconds).length,
    serious: (kind) =>
      runs.filter((run) => run.kind === kind).flatMap((run) => run.problems).filter(isSerious).length,
    no: votes.filter((vote) => vote.no.includes(role)).length,
    picked: votes.filter((vote) => vote.best === role).length,
  }
}

function report(role: ModelRole, runs: ScoredRun[], votes: ScoredVote[]): ModelReport {
  const mine = tally(role, runs, votes)
  const today = tally('today', runs, votes)
  const recipeRuns = mine.runs.filter((run) => run.kind !== 'list')
  const seconds = mine.runs.map((run) => run.seconds).filter((s): s is number => s !== null)
  const cents = recipeRuns.length
    ? (recipeRuns.reduce((sum, run) => sum + run.costUsd, 0) / recipeRuns.length) * 100
    : null
  const own = mine.serious('recipe') + mine.serious('list')
  const ownToday = today.serious('recipe') + today.serious('list')
  const problems = mine.runs.flatMap((run) => run.problems)

  const marks: MarkLine[] = [
    {
      label: 'Comes out in time',
      passed: mine.runs.length > 0 && mine.failed === 0,
      detail: mine.failed === 0 ? 'every time' : `failed ${mine.failed} of ${mine.runs.length}`,
    },
    {
      label: 'Matches the answer key',
      passed: mine.serious('known') === 0 && !recipeRuns.some((r) => r.kind === 'known' && r.failure),
      detail: recipeRuns.some((r) => r.kind === 'known' && r.failure)
        ? 'one did not come out'
        : count(mine.serious('known'), 'mistake'),
    },
    {
      label: 'Your own recipes',
      passed: own <= ownToday,
      detail:
        role === 'today'
          ? count(own, 'possible mistake')
          : `${count(own, 'possible mistake')}, today's AI has ${ownToday}`,
    },
    {
      label: 'Turned down',
      passed: mine.no <= today.no,
      detail: role === 'today' ? count(mine.no, 'time') : `${count(mine.no, 'time')}, today's AI ${today.no}`,
    },
    {
      label: 'Cost per recipe',
      passed: cents !== null && cents <= PASS_MARK.maxCentsPerRecipe,
      detail: cents === null ? 'not known' : `${cents.toFixed(1)} cents`,
    },
  ]

  return {
    role,
    name: NAMES[role],
    picked: mine.picked,
    turnedDown: mine.no,
    answers: votes.length,
    medianSeconds: median(seconds),
    slowestSeconds: seconds.length ? Math.max(...seconds) : null,
    centsPerRecipe: cents,
    seriousProblems: problems.filter(isSerious).length,
    smallProblems: problems.filter((problem) => !isSerious(problem)).length,
    marks,
    passed: marks.every((mark) => mark.passed),
    incomplete: mine.runs.some((run) => run.failure === 'service'),
  }
}

/** Applies the pass mark. Nothing here switches a model; it only says what the test showed. */
export function judge(
  runs: ScoredRun[],
  votes: ScoredVote[],
): { headline: string; explanation: string; models: ModelReport[] } {
  const models = (['today', 'next', 'strong'] as const).map((role) => report(role, runs, votes))
  const [today, next, strong] = models

  if (today.incomplete || next.incomplete || strong.incomplete) {
    const names = models.filter((model) => model.incomplete).map((model) => model.name)
    return {
      models,
      headline: 'The test is not complete',
      explanation: `Some versions from ${names.join(' and ')} never came in, so this can't pick a winner fairly. Google did not answer, or the test reached its spending limit.`,
    }
  }

  if (strong.passed && (!next.passed || strong.picked >= next.picked + PASS_MARK.extraPicksForStrong)) {
    return {
      models,
      headline: `${strong.name} did best`,
      explanation: next.passed
        ? `It passed every mark and was picked ${count(strong.picked - next.picked, 'more time')} than ${next.name}, which is what its higher price asked for.`
        : `It is the only new one that passed every mark. ${next.name} did not.`,
    }
  }
  if (next.passed) {
    return {
      models,
      headline: `${next.name} is good enough to switch to`,
      explanation: `It passed every mark. ${strong.name} costs more and did not win by enough to be worth it.`,
    }
  }
  return {
    models,
    headline: "Stay with today's AI for now",
    explanation:
      'Neither new one passed every mark. Google keeps the one you have until at least May 7, 2027, so there is time to improve the instructions and test again.',
  }
}
