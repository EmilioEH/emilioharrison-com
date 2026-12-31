import type { GoogleGenAI } from '@google/genai'
import {
  createGeminiClient,
  readRecipePhotosCore,
  type RecipePhoto,
  type RecipePhotosResult,
} from '@emilio/culinary'
import { MAX_RECIPE_PHOTOS, photoProblemText } from '$lib/recipes/photo-pages'
import { sniffImageType } from './image-sniff'

/** Someone is waiting with the screen open, so this can take longer than work done on its own. */
const READ_TIMEOUT_MS = 60_000
/** The app shrinks photos to well under this before sending them. */
const MAX_PHOTO_BYTES = 6 * 1024 * 1024
/** The kinds of picture the AI can open. */
const READABLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])

export type ReadPhotosResult =
  | { status: 200; body: RecipePhotosResult }
  | { status: 400 | 413 | 415 | 422 | 502 | 503 | 504; body: { error: string } }

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(binary)
}

export async function readUploadedPhotos(params: {
  files: File[]
  geminiApiKey?: string
  createGemini?: (apiKey: string) => Promise<GoogleGenAI>
  signal?: AbortSignal
}): Promise<ReadPhotosResult> {
  const { files } = params
  const fail = (status: 400 | 413 | 415 | 422 | 502 | 503 | 504, error: string) =>
    ({ status, body: { error } }) as const

  if (files.length === 0) return fail(400, 'Add a photo of the recipe first.')
  if (files.length > MAX_RECIPE_PHOTOS) {
    return fail(400, `Add up to ${MAX_RECIPE_PHOTOS} photos for one recipe.`)
  }
  if (files.some((file) => file.size > MAX_PHOTO_BYTES)) {
    return fail(413, 'One of the photos is too big. Take it again, or choose another one.')
  }

  const photos: RecipePhoto[] = []
  for (const file of files) {
    const bytes = new Uint8Array(await file.arrayBuffer())
    const kind = sniffImageType(bytes.subarray(0, 16))
    if (!kind || !READABLE_TYPES.has(kind.mime)) {
      return fail(415, "One of the files isn't a photo that can be read. Choose a JPG or PNG.")
    }
    photos.push({ mimeType: kind.mime, data: toBase64(bytes) })
  }

  const apiKey = params.geminiApiKey?.trim()
  if (!apiKey) return fail(503, "Reading photos isn't set up on the server yet.")

  try {
    const gemini = await (params.createGemini ?? createGeminiClient)(apiKey)
    const found = await readRecipePhotosCore(gemini, photos, {
      timeoutMs: READ_TIMEOUT_MS,
      externalSignal: params.signal,
    })
    if (!found.text) {
      const [first] = found.problems
      return fail(
        422,
        photos.length === 1
          ? photoProblemText('This photo', first.problem)
          : 'None of these photos could be read. Take them again in good light, with the page flat.',
      )
    }
    return { status: 200, body: found }
  } catch (err) {
    console.error('[read-photos] Could not read the photos:', err)
    const message = err instanceof Error ? `${err.name} ${err.message}` : ''
    if (/timed?\s*out|abort/i.test(message)) {
      return fail(504, 'Reading the photos took too long. Please try again.')
    }
    return fail(502, "The photos couldn't be read right now. Please try again.")
  }
}
