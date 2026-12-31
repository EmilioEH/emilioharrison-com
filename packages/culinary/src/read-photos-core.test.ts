import { describe, expect, it, vi } from 'vitest'
import type { GoogleGenAI } from '@google/genai'
import { readRecipePhotosCore } from './read-photos-core'

const page = { mimeType: 'image/jpeg', data: 'AAAA' }

function answering(answer: unknown) {
  const generateContent = vi.fn(async (_request: unknown) => ({ text: JSON.stringify(answer) }))
  return { gemini: { models: { generateContent } } as unknown as GoogleGenAI, generateContent }
}

describe('readRecipePhotosCore', () => {
  it('sends every page in one request and joins their words in page order', async () => {
    const { gemini, generateContent } = answering({
      title: ' Butter Rolls ',
      pages: [
        { page: 2, problem: 'none', text: '1. Knead for 8 minutes.' },
        { page: 1, problem: 'none', text: 'Butter Rolls\n\n3¼ cups flour' },
      ],
    })
    const result = await readRecipePhotosCore(gemini, [page, page], { timeoutMs: 1000 })

    expect(result).toEqual({
      title: 'Butter Rolls',
      text: 'Butter Rolls\n\n3¼ cups flour\n\n1. Knead for 8 minutes.',
      problems: [],
    })
    expect(generateContent).toHaveBeenCalledTimes(1)
    const { contents, model, config } = generateContent.mock.calls[0][0] as {
      model: string
      config: { mediaResolution?: string }
      contents: Array<{ parts: Array<{ text?: string; inlineData?: unknown }> }>
    }
    expect(model).toBe('gemini-3.5-flash-lite')
    expect(config.mediaResolution).toBe('MEDIA_RESOLUTION_HIGH')
    expect(contents[0].parts.filter((part) => part.inlineData)).toHaveLength(2)
    expect(contents[0].parts.at(-1)?.text).toContain('Never guess an amount')
  })

  it('names the pages it could not use, including one the AI left out', async () => {
    const { gemini } = answering({
      title: '',
      pages: [
        { page: 1, problem: 'none', text: '2 cups flour' },
        { page: 2, problem: 'no_recipe', text: '' },
        // Words from a page it calls blurry would be guesses.
        { page: 3, problem: 'blurry', text: '4 cups of something' },
      ],
    })
    const result = await readRecipePhotosCore(gemini, [page, page, page, page], { timeoutMs: 1000 })

    expect(result).toEqual({
      text: '2 cups flour',
      problems: [
        { page: 2, problem: 'no_recipe' },
        { page: 3, problem: 'blurry' },
        { page: 4, problem: 'blurry' },
      ],
    })
  })
})
