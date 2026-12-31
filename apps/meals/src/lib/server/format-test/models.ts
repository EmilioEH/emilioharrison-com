import type { ThinkingLevel } from '@google/genai'
import type { GeminiSettings } from '@emilio/culinary'
import type { ClaudeSettings } from './claude'

/**
 * The second round: two Claudes against the Gemini that did best in the first one.
 * `strong` keeps its name from the first round, so its saved answers still fit.
 */
export const WAYS = ['haiku', 'haiku-more', 'sonnet', 'strong'] as const
export type Way = (typeof WAYS)[number]

type TestedWay = {
  /** Dollars per million tokens, from each company's pricing page on Dec 31, 2026. */
  price: { input: number; output: number }
} & (
  | { company: 'anthropic'; settings: ClaudeSettings }
  | { company: 'google'; settings: GeminiSettings & { maxOutputTokens: number } }
)

/** Thinking counts as output, and Claude counts the same text as more tokens than Gemini does. */
const CLAUDE_MAX_TOKENS = 16_000

export const TESTED: Record<Way, TestedWay> = {
  haiku: {
    company: 'anthropic',
    price: { input: 0.1, output: 0.5 },
    settings: { model: 'claude-haiku-5-5', effort: 'medium', maxTokens: CLAUDE_MAX_TOKENS },
  },
  /** So cheap that extra thinking still costs less than the others. */
  'haiku-more': {
    company: 'anthropic',
    price: { input: 0.1, output: 0.5 },
    settings: { model: 'claude-haiku-5-5', effort: 'high', maxTokens: CLAUDE_MAX_TOKENS },
  },
  /** Low, like the Gemini it is compared with. */
  sonnet: {
    company: 'anthropic',
    price: { input: 2, output: 10 },
    settings: { model: 'claude-sonnet-5-6', effort: 'low', maxTokens: CLAUDE_MAX_TOKENS },
  },
  /** Exactly as in the first round. */
  strong: {
    company: 'google',
    price: { input: 1.5, output: 7.5 },
    settings: {
      model: 'gemini-helium',
      thinkingConfig: { thinkingLevel: 'LOW' as ThinkingLevel },
      maxOutputTokens: 9_000,
    },
  },
}

/** This round, both companies together, can never spend more than this. */
export const LIMIT_USD = 0.95
/** A guess to show before starting. */
export const EXPECTED_USD = 0.6

export const costOf = (way: Way, inputTokens: number, outputTokens: number) =>
  (inputTokens * TESTED[way].price.input + outputTokens * TESTED[way].price.output) / 1_000_000

/** The most one question can cost. Set aside before it is asked, and swapped for the real cost after. */
export function mostItCanCost(way: Way, inputCharacters: number): number {
  const tested = TESTED[way]
  const longest = tested.company === 'google' ? tested.settings.maxOutputTokens : tested.settings.maxTokens
  return costOf(way, Math.ceil(inputCharacters / 2) + 2_000, longest)
}
