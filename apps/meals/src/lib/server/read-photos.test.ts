import type { GoogleGenAI } from '@google/genai'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { readUploadedPhotos } from './read-photos'

const jpg = (size = 40) => {
  const bytes = new Uint8Array(size)
  bytes.set([0xff, 0xd8, 0xff, 0xe0])
  return new File([bytes], 'page.jpg', { type: 'image/jpeg' })
}

const geminiThat = (generateContent: (request: any) => Promise<{ text: string }>) => async () =>
  ({ models: { generateContent } }) as unknown as GoogleGenAI
const saying = (...pages: Array<[problem: string, text: string]>) =>
  geminiThat(async () => ({
    text: JSON.stringify({
      title: 'Rolls',
      pages: pages.map(([problem, text], i) => ({ page: i + 1, problem, text })),
    }),
  }))
const read = (files: File[], createGemini = saying(['none', '2 cups flour'])) =>
  readUploadedPhotos({ files, geminiApiKey: 'key', createGemini })

describe('readUploadedPhotos', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  it('gives back the words, and sends the photo unchanged', async () => {
    let sent = ''
    const result = await read(
      [jpg(100_000)],
      geminiThat(async ({ contents }) => {
        sent = contents[0].parts[0].inlineData.data
        return { text: '{"title":"Rolls","pages":[{"page":1,"problem":"none","text":"2 cups flour"}]}' }
      }),
    )
    expect(result).toEqual({
      status: 200,
      body: { title: 'Rolls', text: '2 cups flour', problems: [] },
    })
    expect(atob(sent)).toHaveLength(100_000)
  })

  it('still gives the pages it could read when one is blurry', async () => {
    const result = await read([jpg(), jpg()], saying(['none', '2 cups flour'], ['blurry', '']))
    expect(result.body).toMatchObject({ problems: [{ page: 2, problem: 'blurry' }] })
  })

  it.each<[string, () => ReturnType<typeof read>, number, RegExp]>([
    ['no photo', () => read([]), 400, /Add a photo/],
    ['too many', () => read(Array.from({ length: 7 }, () => jpg())), 400, /up to 6/],
    ['too big', () => read([jpg(7 * 1024 * 1024)]), 413, /too big/],
    ['another kind of file', () => read([new File(['<svg/>'], 'a.jpg')]), 415, /JPG or PNG/],
    ['blurry', () => read([jpg()], saying(['blurry', ''])), 422, /too hard to read/],
    ['a photo of the dog', () => read([jpg()], saying(['no_recipe', ''])), 422, /doesn't show a recipe/],
    ['all pages blurry', () => read([jpg(), jpg()], saying(['blurry', ''], ['blurry', ''])), 422, /None of these/],
    ['half an answer', () => read([jpg()], geminiThat(async () => ({ text: '{"title' }))), 502, /right now/],
    [
      'the AI being too slow',
      () => read([jpg()], geminiThat(() => Promise.reject(new Error('AI request timed out')))),
      504,
      /too long/,
    ],
    ['no key', () => readUploadedPhotos({ files: [jpg()] }), 503, /isn't set up/],
  ])('says what is wrong: %s', async (_, run, status, message) => {
    const result = await run()
    expect(result.status).toBe(status)
    expect((result.body as { error: string }).error).toMatch(message)
  })
})
