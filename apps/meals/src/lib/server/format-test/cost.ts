import type { GeminiCallReport } from '@emilio/culinary'

/** Dollars per million tokens for `gemini-helium`, from Google's pricing page on Dec 31, 2026. */
const PRICE = { input: 1.5, output: 7.5 }
/** The app's own ceiling for one answer, thinking included. */
export const MAX_OUTPUT_TOKENS = 16_000

/** The whole test can never spend more than this. */
export const LIMIT_USD = 0.98
/** A guess to show before starting: about 4 cents for each of the eleven. */
export const EXPECTED_USD = 0.45
/** A recipe that has already cost this much gets no further answers. Most take 3 to 5 cents. */
export const RUN_STOP_USD = 0.1

const usd = (input: number, output: number) => (input * PRICE.input + output * PRICE.output) / 1_000_000

export const costOf = (calls: ReadonlyArray<Pick<GeminiCallReport, 'inputTokens' | 'outputTokens'>>) =>
  calls.reduce((sum, call) => sum + usd(call.inputTokens, call.outputTokens), 0)

/** The most one answer can cost. A second try sends the first answer along. */
export const mostOneAnswerCosts = (inputCharacters: number) =>
  usd(Math.ceil(inputCharacters / 2) + 6_000 + MAX_OUTPUT_TOKENS, MAX_OUTPUT_TOKENS)

/** Set aside before Google is asked, and swapped for the real cost after. */
export const mostOneRunCosts = (inputCharacters: number) => RUN_STOP_USD + mostOneAnswerCosts(inputCharacters)
