import type { GenerateContentResponse, ThinkingConfig } from '@google/genai'

/** Which Gemini model to call, for callers that compare models. The app itself leaves this out. */
export interface GeminiSettings {
  model: string
  thinkingConfig: ThinkingConfig
  maxOutputTokens: number
}

/** What one answer from Gemini took. Thinking is billed as output, so it is counted there. */
export interface GeminiCallReport {
  text: string
  inputTokens: number
  outputTokens: number
}

export interface GeminiCallOptions {
  settings?: GeminiSettings
  onCall?: (report: GeminiCallReport) => void
}

export function readGeminiCall(response: GenerateContentResponse): GeminiCallReport {
  const usage = response.usageMetadata
  return {
    text: typeof response.text === 'string' ? response.text : '',
    inputTokens: usage?.promptTokenCount ?? 0,
    outputTokens: (usage?.candidatesTokenCount ?? 0) + (usage?.thoughtsTokenCount ?? 0),
  }
}
