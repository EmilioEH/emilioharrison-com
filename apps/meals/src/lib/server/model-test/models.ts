import type { ThinkingLevel } from '@google/genai'
import type { GeminiCallReport, GeminiSettings } from '@emilio/culinary'
import type { ModelRole } from '$lib/model-test/types'

interface TestedModel {
  /** Dollars per million tokens, from https://ai.google.dev/gemini-api/docs/pricing (Dec 28, 2026). */
  price: { input: number; output: number }
  settings: GeminiSettings & { maxOutputTokens: number }
}

/**
 * Enough for the longest recipe several times over. It also fixes the most one answer can cost,
 * which is what lets the budget below be a real limit.
 */
const MAX_OUTPUT_TOKENS = 12_000

export const TESTED_MODELS: Record<ModelRole, TestedModel> = {
  /** What the app used when the test was made. Written out, so a switch can't rename the results. */
  today: {
    price: { input: 0.25, output: 1.5 },
    settings: {
      model: 'gemini-3.1-flash-lite',
      thinkingConfig: { thinkingBudget: 0 },
      maxOutputTokens: MAX_OUTPUT_TOKENS,
    },
  },
  next: {
    price: { input: 0.3, output: 2.5 },
    settings: {
      model: 'gemini-3.5-flash-lite',
      thinkingConfig: { thinkingLevel: 'MINIMAL' as ThinkingLevel },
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
export const LIMIT_USD = 1
/** A guess to show before starting: about 24 answers of 2,700 tokens in and 2,500 out. */
export const EXPECTED_USD = 0.4

const usd = (role: ModelRole, inputTokens: number, outputTokens: number) =>
  (inputTokens * TESTED_MODELS[role].price.input + outputTokens * TESTED_MODELS[role].price.output) /
  1_000_000

export const costOf = (role: ModelRole, calls: readonly GeminiCallReport[]) =>
  calls.reduce((sum, call) => sum + usd(role, call.inputTokens, call.outputTokens), 0)

/**
 * The most one version can cost: a full first answer, then a full second one that has to read the
 * first. Set aside before calling Google, and swapped for the real cost afterwards.
 */
export function mostItCanCost(role: ModelRole, inputCharacters: number): number {
  const instructions = 5_000
  const read = Math.ceil(inputCharacters / 2) + instructions
  return usd(role, read * 2 + MAX_OUTPUT_TOKENS, MAX_OUTPUT_TOKENS * 2)
}
