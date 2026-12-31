import type { Row } from './amount-check.svelte'
import { photoText } from './list-text'
import type { Fix } from './types'
import { ZIP_OVERHEAD, makeZip, type ZipFile } from './zip'

/** The chat takes files of up to 30 MB. This leaves room to spare. */
export const MAX_ZIP_BYTES = 24 * 1024 * 1024
/** Smaller photos go in as they are. */
const LARGE_PHOTO_BYTES = 1024 * 1024
/** Enough for the small fractions on a page with two columns. */
const LONGEST_SIDE = 2400
const TRIES = 3

const EXTENSIONS: Record<string, string> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/heic': 'heic', 'image/heif': 'heif', 'image/gif': 'gif', 'image/avif': 'avif',
}

interface PackRecipe {
  number: string
  title: string
  rows: Row[]
  photos: Array<{ address: string; name: string; bytes?: Uint8Array }>
}

export interface PhotoPack {
  files: Array<{ name: string; blob: Blob }>
  photos: number
  /** Recipes with a photo that couldn't be fetched. */
  missing: string[]
}

/** A file name that every phone and computer takes. */
export const fileTitle = (title: string) =>
  title
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, 'and')
    .replace(/['’]/g, '')
    .replace(/[^\w ().,-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 60)
    .replace(/[ .]+$/, '') || 'Recipe'

/** Draws a big photo smaller. One that can't be drawn here stays as it is. */
async function shrink(photo: Blob): Promise<Blob> {
  if (photo.size <= LARGE_PHOTO_BYTES) return photo
  try {
    const image = await createImageBitmap(photo)
    const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.width * scale)
    canvas.height = Math.round(image.height * scale)
    const context = canvas.getContext('2d')!
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    image.close()
    const smaller = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.88))
    return smaller && smaller.size < photo.size ? smaller : photo
  } catch {
    return photo
  }
}

async function fetchPhoto(address: string, pauseMs: number): Promise<Blob | null> {
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    try {
      const response = await fetch(address)
      const photo = response.ok ? await response.blob() : null
      if (photo?.type.startsWith('image/') && photo.size > 0) return photo
      if (response.status === 404) return null
    } catch {
      // No connection for a moment, or a website that doesn't let the app in.
    }
    if (attempt < TRIES) await new Promise((resolve) => setTimeout(resolve, pauseMs * attempt))
  }
  return null
}

function byRecipe(rows: readonly Row[]): PackRecipe[] {
  const recipes = new Map<string, Row[]>()
  for (const row of rows) recipes.set(row.recipeId, [...(recipes.get(row.recipeId) ?? []), row])
  return [...recipes.values()].map((some, index) => ({
    number: String(index + 1).padStart(2, '0'),
    title: some[0].recipe.title,
    rows: some,
    photos: some[0].recipe.photos.map((address) => ({ address, name: '' })),
  }))
}

const ANSWERS = { fix: 'Put right', leave: 'Leave it', unsure: 'Not sure' } as const

/** Everything somebody needs to compare the photos with the recipes, in plain words. */
export function packList(recipes: readonly PackRecipe[], fixes: readonly Fix[], unread: ReadonlyArray<{ title: string; line: string }>): string {
  const amounts = recipes.reduce((sum, { rows }) => sum + rows.length, 0)
  const parts = [
    `Our Table: ${amounts} amounts to check, in ${recipes.length} recipes`,
    'A clean-up on July 26, 2026 could drop the first number of an amount, so 1 1/2 became 1/2. For each amount: does the printed page have the saved one, or the suspected one?',
  ]
  for (const { number, title, rows, photos } of recipes) {
    const [{ recipe }] = rows
    parts.push(
      [
        `${number}. ${title}`,
        ...photos.map(({ name }) => `   Photo: ${name || 'could not be fetched'}`),
        ...(recipe.sourceUrl ? [`   Web page: ${recipe.sourceUrl}`] : []),
        ...(photos.length === 0 && !recipe.sourceUrl ? ['   No photo and no web page.'] : []),
        ...rows.flatMap((row) => [
          `   - ${row.food}`,
          `     Saved line: ${row.line}`,
          `     Saved amount: ${row.now}`,
          `     Suspected amount: ${row.was}`,
          ...(row.choice ? [`     Answer on the page: ${ANSWERS[row.choice]}`] : []),
          ...[...row.reasons, ...(row.photo ? [photoText(row.photo)] : [])].map((reason) => `     Known: ${reason}`),
          ...(row.steps.length > 0 ? row.steps.map((step) => `     ${step}`) : ['     No step names it.']),
        ]),
      ].join('\n'),
    )
  }
  if (unread.length > 0) {
    parts.push(
      ['Lines the app counts as 1, because of how their fraction is written:', ...unread.map(({ title, line }) => `   - ${title}: ${line}`)].join('\n'),
    )
  }
  const corrected = fixes.flatMap(({ title, fixedAt, items }) =>
    items.map(({ food, now, was }) => `   - ${title}: ${food}: ${now} became ${was} (${fixedAt.slice(0, 10)})`),
  )
  parts.push([`Corrected on the page already: ${corrected.length}`, ...corrected].join('\n'))
  return `${parts.join('\n\n')}\n`
}

/** Fetches the photos and puts them into one zip, or a few when they don't fit. Changes nothing. */
export async function makePhotoPack(
  { rows, fixes, unread }: { rows: readonly Row[]; fixes: readonly Fix[]; unread: ReadonlyArray<{ title: string; line: string }> },
  onProgress: (done: number, total: number) => void,
  { maxBytes = MAX_ZIP_BYTES, pauseMs = 1000 } = {},
): Promise<PhotoPack> {
  const recipes = byRecipe(rows)
  const wanted = recipes.flatMap((recipe) => recipe.photos.map((photo, index) => ({ recipe, photo, index })))
  let done = 0
  onProgress(0, wanted.length)
  const queue = [...wanted]
  // Two at a time: a phone has little memory for big photos.
  const worker = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const { recipe, photo, index } = next
      const found = await fetchPhoto(photo.address, pauseMs)
      if (found) {
        const small = await shrink(found)
        photo.bytes = new Uint8Array(await small.arrayBuffer())
        const page = recipe.photos.length > 1 ? ` - page ${index + 1}` : ''
        photo.name = `${recipe.number} ${fileTitle(recipe.title)}${page}.${EXTENSIONS[small.type] ?? 'jpg'}`
      }
      onProgress(++done, wanted.length)
    }
  }
  await Promise.all([worker(), worker()])

  const list: ZipFile = { name: 'list.txt', bytes: new TextEncoder().encode(packList(recipes, fixes, unread)) }
  const parts: ZipFile[][] = [[]]
  let size = list.bytes.length
  for (const { photos } of recipes) {
    const files = photos.flatMap(({ name, bytes }) => (bytes ? [{ name, bytes }] : []))
    const added = files.reduce((sum, { bytes }) => sum + bytes.length + ZIP_OVERHEAD, 0)
    // The pages of one recipe stay together.
    if (size + added > maxBytes && parts[parts.length - 1].length > 0) {
      parts.push([])
      size = list.bytes.length
    }
    parts[parts.length - 1].push(...files)
    size += added
  }
  return {
    files: parts.map((files, index) => ({
      name: parts.length === 1 ? 'our-table-photos.zip' : `our-table-photos-${index + 1}-of-${parts.length}.zip`,
      blob: makeZip([list, ...files]),
    })),
    photos: wanted.filter(({ photo }) => photo.bytes).length,
    missing: recipes.filter(({ photos }) => photos.some(({ bytes }) => !bytes)).map(({ title }) => title),
  }
}
