import type Anthropic from '@anthropic-ai/sdk'
import type { AskAi, FormatSchema, GeminiCallReport } from '@emilio/culinary'

export interface ClaudeSettings {
  model: string
  effort: 'low' | 'medium' | 'high'
  maxTokens: number
}

/** `onTry` runs before each attempt, so waiting for a busy server is not counted as thinking. */
export async function createClaudeClient(apiKey: string, onTry: () => void): Promise<Anthropic> {
  const { default: Anthropic } = await import('@anthropic-ai/sdk')
  return new Anthropic({
    apiKey,
    maxRetries: 4,
    fetch: (url, init) => {
      onTry()
      return fetch(url, init)
    },
  })
}

/** Gemini and Claude write the same shape down differently. */
export function toJsonSchema(schema: FormatSchema): Record<string, unknown> {
  const type = String(schema.type).toLowerCase()
  if (type === 'array') return { type, items: toJsonSchema(schema.items ?? {}) }
  if (type !== 'object') return { type }
  return {
    type,
    properties: Object.fromEntries(
      Object.entries(schema.properties ?? {}).map(([key, value]) => [key, toJsonSchema(value)]),
    ),
    required: schema.required ?? [],
    additionalProperties: false,
  }
}

export function askClaude(
  client: Anthropic,
  { model, effort, maxTokens }: ClaudeSettings,
  onCall: (report: GeminiCallReport) => void,
): AskAi {
  return async (turns, schema, signal) => {
    const message = await client.messages.create(
      {
        model,
        max_tokens: maxTokens,
        thinking: { type: 'adaptive' },
        output_config: { effort, format: { type: 'json_schema', schema: toJsonSchema(schema) } },
        messages: turns.map(({ role, text }) => ({ role: role === 'model' ? 'assistant' : 'user', content: text })),
      },
      { signal },
    )
    const text = message.content.reduce((last, block) => (block.type === 'text' ? block.text : last), '')
    const { input_tokens, cache_creation_input_tokens, cache_read_input_tokens, output_tokens } = message.usage
    onCall({
      text,
      inputTokens: input_tokens + (cache_creation_input_tokens ?? 0) + (cache_read_input_tokens ?? 0),
      outputTokens: output_tokens,
    })
    if (message.stop_reason === 'refusal') throw new Error('Claude declined to answer')
    // Cut off or not in the right shape: this can't be read as JSON, so it is asked once more.
    return message.stop_reason === 'end_turn' && text ? text : '(unfinished)'
  }
}
