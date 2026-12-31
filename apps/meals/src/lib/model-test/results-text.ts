import type { FailureKind, ModelReport, Problem, TestItemView, TestResults } from './types'

export const PROBLEM_WORDS: Record<Problem['kind'], string> = {
  missing: 'Missing ingredient',
  amount: 'Different amount',
  added: 'Added ingredient',
  'time-lost': 'Missing time or heat',
  'time-added': 'Made-up time or heat',
  'step-lost': 'Maybe a missing step',
  'step-order': 'Steps out of order',
  'step-added': 'Maybe a made-up step',
  'list-lost': 'Left off the list',
  'step-long': 'Long step',
  'tip-added': 'Made-up tip',
}

export const FAILURE_WORDS: Record<FailureKind, string> = {
  answer: 'The answer was not usable, so the app would have shown an error.',
  slow: 'No answer within a minute.',
  service: 'This version never came in.',
}

export const seconds = (value: number | null) => (value === null ? '–' : `${value.toFixed(1)} s`)
export const cents = (value: number | null) => (value === null ? '–' : `${value.toFixed(1)}¢`)

export const pickedText = (model: ModelReport) => `${model.picked} of ${model.answers}`

/** The whole result as plain text, to paste into a chat. Holds recipe titles but no recipes. */
export function resultsAsText(results: TestResults, items: readonly TestItemView[]): string {
  const nameOf = new Map(results.models.map((model) => [model.role, model.name]))
  const lines = ['Our Table AI test', results.headline, results.explanation, '']
  for (const model of results.models) {
    lines.push(
      `${model.name}: picked ${pickedText(model)}, turned down ${model.turnedDown}, ` +
        `usual ${seconds(model.medianSeconds)}, slowest ${seconds(model.slowestSeconds)}, ` +
        `${cents(model.centsPerRecipe)} per recipe`,
      ...model.marks.map((mark) => `  ${mark.passed ? 'pass' : 'FAIL'} ${mark.label}: ${mark.detail}`),
    )
  }
  for (const item of results.items) {
    lines.push('', items.find((entry) => entry.key === item.key)?.title ?? item.key)
    for (const run of Object.values(item.slots)) {
      lines.push(
        `  ${nameOf.get(run.role)}: ${run.failure ? `failed (${run.failure})` : seconds(run.seconds)}, ${cents(run.cents)}`,
        ...run.problems.map((problem) => `    ${PROBLEM_WORDS[problem.kind]}: ${problem.text}`),
      )
    }
  }
  lines.push('', `Spent: ${cents(results.spentCents)}`)
  return lines.join('\n')
}
