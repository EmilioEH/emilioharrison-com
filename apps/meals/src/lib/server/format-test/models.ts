import type { ThinkingLevel } from '@google/genai'
import type { GeminiCallReport, GeminiSettings } from '@emilio/culinary'

/** Three ways to run the same questions, cheapest first. */
export const WAYS = ['lite', 'lite-thinking', 'strong'] as const
export type Way = (typeof WAYS)[number]

/** One answer can't be longer than this, thinking included, so its cost has a ceiling. */
const MAX_OUTPUT_TOKENS = 9_000
/** Two questions, and each can be sent back once. */
const MAX_ASKS = 4

interface TestedWay {
  /** Dollars per million tokens, from Google's pricing page on Dec 31, 2026. */
  price: { input: number; output: number }
  settings: GeminiSettings & { maxOutputTokens: number }
}

export const TESTED: Record<Way, TestedWay> = {
  /** What the app uses today. */
  lite: {
    price: { input: 0.3, output: 2.5 },
    settings: {
      model: 'gemini-3.5-flash-lite',
      thinkingConfig: { thinkingLevel: 'MINIMAL' as ThinkingLevel },
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  },
  /** The same AI, given time to think first. */
  'lite-thinking': {
    price: { input: 0.3, output: 2.5 },
    settings: {
      model: 'gemini-3.5-flash-lite',
      thinkingConfig: { thinkingLevel: 'MEDIUM' as ThinkingLevel },
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  },
  strong: {
    price: { input: 1.5, output: 7.5 },
    settings: {
      model: 'gemini-helium',
      thinkingConfig: { thinkingLevel: 'LOW' as ThinkingLevel },
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  },
}

/** The whole test can never spend more than this. */
export const LIMIT_USD = 0.9
/** A guess to show before starting. */
export const EXPECTED_USD = 0.5

const usd = (way: Way, input: number, output: number) =>
  (input * TESTED[way].price.input + output * TESTED[way].price.output) / 1_000_000

export const costOf = (way: Way, calls: readonly GeminiCallReport[]) =>
  calls.reduce((sum, call) => sum + usd(way, call.inputTokens, call.outputTokens), 0)

/** The most one run can cost. Set aside before Google is asked, and swapped for the real cost after. */
export function mostItCanCost(way: Way, inputCharacters: number): number {
  const read = Math.ceil(inputCharacters / 2) + 5_000 + MAX_OUTPUT_TOKENS
  return usd(way, read * MAX_ASKS, MAX_OUTPUT_TOKENS * MAX_ASKS)
}
