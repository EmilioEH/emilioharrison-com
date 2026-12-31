import type { RecipePhotosResult } from '@emilio/culinary'
import { mealsApiUrl } from '$lib/firebase/client'

/** Big enough to read small print, and a tenth of what a phone's camera makes. */
const PAGE_LONGEST_SIDE = 2000
const THUMB_WIDTH = 420

/** Draws a photo again at another size, the right way up, as a JPG. Null if it can't be opened. */
export async function resizePhoto(
  file: Blob,
  scaleFor: (width: number, height: number) => number,
  quality: number,
  name = 'photo.jpg',
): Promise<File | null> {
  if (typeof document === 'undefined') return null
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    await new Promise((resolve, reject) => {
      img.onload = resolve
      img.onerror = reject
      img.src = url
    })
    const scale = Math.min(1, scaleFor(img.width, img.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(img.width * scale))
    canvas.height = Math.max(1, Math.round(img.height * scale))
    const context = canvas.getContext('2d')
    if (!context) return null
    context.drawImage(img, 0, 0, canvas.width, canvas.height)
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', quality),
    )
    return blob && new File([blob], name, { type: 'image/jpeg' })
  } catch {
    return null
  } finally {
    URL.revokeObjectURL(url)
  }
}

export const shrinkPage = (file: Blob) =>
  resizePhoto(file, (width, height) => PAGE_LONGEST_SIDE / Math.max(width, height), 0.85)

export const makeThumb = (file: Blob) =>
  resizePhoto(file, (width) => THUMB_WIDTH / width, 0.82, 'thumb.jpg')

export async function uploadPhoto(
  file: File,
  thumb: File | null = null,
): Promise<{ imageUrl: string; thumbUrl?: string }> {
  const form = new FormData()
  form.append('file', file)
  if (thumb) form.append('thumb', thumb)
  const response = await fetch(mealsApiUrl('/api/uploads'), {
    method: 'POST',
    credentials: 'include',
    body: form,
  })
  const saved = (await response.json().catch(() => null)) as {
    url?: string
    thumbUrl?: string
    error?: string
  } | null
  if (!response.ok || !saved?.url) {
    throw new Error(saved?.error || `Photo upload failed (${response.status}).`)
  }
  return { imageUrl: saved.url, ...(saved.thumbUrl ? { thumbUrl: saved.thumbUrl } : {}) }
}

/** Saves the pages with the recipe, the first one with a small copy for the list. */
export async function uploadPages(pages: File[]): Promise<{ urls: string[]; thumbUrl?: string }> {
  const saved = await Promise.all(
    pages.map(async (page, index) => uploadPhoto(page, index === 0 ? await makeThumb(page) : null)),
  )
  return {
    urls: saved.map(({ imageUrl }) => imageUrl),
    ...(saved[0]?.thumbUrl ? { thumbUrl: saved[0].thumbUrl } : {}),
  }
}

/** Has the AI copy out what the pages say. Nothing is saved yet. */
export async function readPhotos(pages: File[]): Promise<RecipePhotosResult> {
  const form = new FormData()
  for (const page of pages) form.append('photo', page)
  let response: Response
  try {
    response = await fetch(mealsApiUrl('/api/read-photos'), {
      method: 'POST',
      credentials: 'include',
      body: form,
    })
  } catch {
    throw new Error("The photos couldn't be sent. Check your connection and try again.")
  }
  const found = (await response.json().catch(() => null)) as
    | (RecipePhotosResult & { error?: string })
    | null
  if (!response.ok || !found?.text) {
    throw new Error(found?.error || "The photos couldn't be read right now. Please try again.")
  }
  return found
}
