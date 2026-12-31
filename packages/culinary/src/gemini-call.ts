import type { GenerateContentResponse, ThinkingConfig } from '@google/genai'

/** Which Gemini model to call, and how. */
export interface GeminiSettings {
  model: string
  thinkingConfig: ThinkingConfig
  /** Leave out to allow the longest answer the model can give: a long week makes a long list. */
  maxOutputTokens?: number
}

/** What one answer from Gemini took. Thinking is billed as output, so it is counted there. */
export interface GeminiCallReport {
  text: string
  inputTokens: number
  outputTokens: number
}

export interface GeminiCallOptions {
  /** For callers that compare models. The app itself leaves this out. */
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
