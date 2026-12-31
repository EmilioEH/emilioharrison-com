import {
  MediaResolution,
  Type as SchemaType,
  type GoogleGenAI,
  type Schema,
  type ThinkingLevel,
} from '@google/genai'
import type { GeminiSettings } from './gemini-call'
import { createTimeoutSignal } from './normalize-recipe-core'

/**
 * Reads photos only; formatting and the shopping list have their own, `GEMINI_TEXT_SETTINGS`.
 * MINIMAL is what the Check amounts page uses to copy lists from the same kind of photo.
 */
export const GEMINI_PHOTO_SETTINGS: GeminiSettings = {
  model: 'gemini-3.5-flash-lite',
  thinkingConfig: { thinkingLevel: 'MINIMAL' as ThinkingLevel },
}

/** One photographed page, as inline bytes. */
export interface RecipePhoto {
  mimeType: string
  /** Base64, with no `data:` prefix. */
  data: string
}

export type PhotoPageProblem = 'blurry' | 'no_recipe'

export interface RecipePhotosResult {
  title?: string
  /** Every word the pages print, in reading order. */
  text: string
  /** Pages that couldn't be used, counted from 1. */
  problems: Array<{ page: number; problem: PhotoPageProblem }>
}

/** What the AI writes where it can't make out a word or a number. The app points people to it. */
export const UNREADABLE_MARK = '[?]'

const PHOTOS_SCHEMA: Schema = {
  type: SchemaType.OBJECT,
  properties: {
    title: { type: SchemaType.STRING },
    pages: {
      type: SchemaType.ARRAY,
      items: {
        type: SchemaType.OBJECT,
        properties: {
          page: { type: SchemaType.NUMBER },
          problem: { type: SchemaType.STRING, enum: ['none', 'blurry', 'no_recipe'] },
          text: { type: SchemaType.STRING },
        },
        required: ['page', 'problem', 'text'],
      },
    },
  },
  required: ['title', 'pages'],
}

function buildPrompt(count: number): string {
  return [
    count === 1
      ? 'This is a photo of a recipe. Copy out what it says.'
      : `These are ${count} photos of one recipe, in page order. Copy out what each one says. Never repeat on one page what is printed on another.`,
    '',
    '- Copy the words and numbers exactly as printed or written. Do not reword, shorten, translate, correct or complete anything, and do not add anything the page does not say.',
    '- Look closely at every fraction: ¼, ⅓, ½, ⅔ and ¾ are easy to mix up. Write each as one character, such as 1½.',
    `- Where a word or a number can't be made out, write ${UNREADABLE_MARK} in its place. Never guess an amount, a time or a temperature.`,
    '- Finish one column before you start the next, and keep each list of ingredients under its own heading.',
    '- Put every heading and every ingredient on its own line, and leave an empty line before a heading. Put each step on one line, with its number if it has one.',
    '- Include the notes and tips the page prints. Leave out page numbers and other recipes on the same page.',
    '',
    'Return one entry in `pages` for each photo. `problem` is "blurry" when most of the page is too blurry, dark or cut off to copy, "no_recipe" when the photo shows no recipe text, and otherwise "none". When there is a problem, leave `text` empty.',
    '`title` is the name of the recipe as printed, or empty if it has none.',
  ].join('\n')
}

/**
 * Copies out the words of photographed recipe pages with one AI call. It only transcribes: putting
 * the recipe into the household format is a separate step, which then has the page's own words to
 * be checked against.
 */
export async function readRecipePhotosCore(
  gemini: GoogleGenAI,
  photos: readonly RecipePhoto[],
  opts: { timeoutMs: number; externalSignal?: AbortSignal },
): Promise<RecipePhotosResult> {
  const { signal, cleanup } = createTimeoutSignal(opts.timeoutMs, opts.externalSignal)
  const { model, ...settings } = GEMINI_PHOTO_SETTINGS
  try {
    const response = await gemini.models.generateContent({
      model,
      contents: [
        {
          role: 'user',
          parts: [
            ...photos.map(({ mimeType, data }) => ({ inlineData: { mimeType, data } })),
            { text: buildPrompt(photos.length) },
          ],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: PHOTOS_SCHEMA,
        abortSignal: signal,
        // Small print needs every detail the AI can get.
        mediaResolution: MediaResolution.MEDIA_RESOLUTION_HIGH,
        ...settings,
      },
    })
    return readAnswer(response.text ?? '', photos.length)
  } finally {
    cleanup()
  }
}

function readAnswer(raw: string, count: number): RecipePhotosResult {
  const answer = JSON.parse(raw) as {
    title?: unknown
    pages?: Array<{ page?: unknown; problem?: unknown; text?: unknown }>
  }
  if (!Array.isArray(answer.pages)) throw new Error('The photo answer has no pages')

  const texts: string[] = []
  const problems: RecipePhotosResult['problems'] = []
  for (let page = 1; page <= count; page++) {
    const found = answer.pages.find((entry) => entry.page === page)
    const text = typeof found?.text === 'string' ? found.text.trim() : ''
    if (text && found?.problem !== 'blurry' && found?.problem !== 'no_recipe') texts.push(text)
    else problems.push({ page, problem: found?.problem === 'no_recipe' ? 'no_recipe' : 'blurry' })
  }
  const title = typeof answer.title === 'string' ? answer.title.trim().slice(0, 300) : ''
  return { ...(title ? { title } : {}), text: texts.join('\n\n'), problems }
}
