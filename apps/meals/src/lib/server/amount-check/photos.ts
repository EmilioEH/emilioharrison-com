import { base } from '$app/paths'
import { sanitizeHttpUrl, sanitizeImageUrl } from '$lib/recipes/recipe-view-model'
import type { FirebaseRestService } from '../firebase-rest'
import { sniffImageType } from '../image-sniff'
import { fetchSafeImage } from '../url-importer'
import type { SavedRecipe } from './evidence'

/** More pages than any recipe here has. It also limits what one reading can cost. */
export const MAX_PHOTOS = 6
const MAX_PHOTO_BYTES = 12 * 1024 * 1024
/** The kinds of picture the AI can open. */
const READABLE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'])
const INLINE = /^data:image\/[\w.+-]+;base64,/i

export interface OpenedPhoto {
  mimeType: string
  bytes: Uint8Array
}

/**
 * The saved photos of the page a recipe was copied from. A recipe from a website keeps a picture of
 * the food instead, which says nothing about amounts.
 */
export function pagePhotos(recipe: SavedRecipe): string[] {
  const usable = (values: unknown[]) => [
    ...new Set(
      values.filter(
        (value): value is string =>
          typeof value === 'string' && (INLINE.test(value.trim()) || sanitizeImageUrl(value) !== null),
      ),
    ),
  ]
  const pages = usable(Array.isArray(recipe.sourcePages) ? recipe.sourcePages : [])
  if (pages.length > 0) return pages.slice(0, MAX_PHOTOS)
  if (sanitizeHttpUrl(recipe.sourceUrl)) return []
  const source = usable([recipe.sourceImage])
  if (source.length > 0) return source
  const others = Array.isArray(recipe.images) ? recipe.images : []
  return usable([...others, recipe.finishedImage]).slice(0, MAX_PHOTOS)
}

/** Where the browser finds them. Very old photos are kept inside the recipe itself. */
export const photoAddresses = (recipe: SavedRecipe): string[] =>
  pagePhotos(recipe).map(
    (photo, index) =>
      sanitizeImageUrl(photo) ?? `${base}/api/amounts/photo?id=${encodeURIComponent(recipe.id)}&page=${index}`,
  )

export async function openPhoto(
  db: Pick<FirebaseRestService, 'downloadFile'>,
  bucketName: string,
  photo: string,
  fetchImage: typeof fetchSafeImage = fetchSafeImage,
): Promise<OpenedPhoto | null> {
  let bytes: Uint8Array | null = null
  if (INLINE.test(photo.trim())) {
    bytes = Uint8Array.from(atob(photo.trim().replace(INLINE, '')), (char) => char.charCodeAt(0))
  } else if (photo.trim().startsWith('/')) {
    const key = decodeURIComponent(photo.trim().split(/[?#]/)[0].split('/').pop() ?? '')
    if (!key || /[\\/\0]|\.\./.test(key)) return null
    const file = await db.downloadFile(bucketName, key)
    bytes = file && new Uint8Array(file)
  } else {
    bytes = await fetchImage(photo)
  }
  if (!bytes || bytes.byteLength > MAX_PHOTO_BYTES) return null
  const kind = sniffImageType(bytes.subarray(0, 16))
  return kind && READABLE_TYPES.has(kind.mime) ? { mimeType: kind.mime, bytes } : null
}
