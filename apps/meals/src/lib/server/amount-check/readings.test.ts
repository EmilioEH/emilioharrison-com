import type { GoogleGenAI } from '@google/genai'
import { describe, expect, it, vi } from 'vitest'
import { FirestoreVersionConflictError, type FirebaseRestService } from '../firebase-rest'
import type { SavedRecipe } from './evidence'
import { checkRecipe } from './find'
import { madeUpRecipe, type MadeUp } from './made-up-recipes'
import { openPhoto, pagePhotos, photoAddresses } from './photos'
import { compareReading, foodHint, mostItCanCost } from './read-photos'
import { readRecipePhotos } from './readings'

const PHOTO = '/protected/recipes/api/uploads/page-1.jpg'
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0])

const soup = (madeUp: MadeUp = {}) =>
  madeUpRecipe({ lines: ['1 1/2 tsp salt', '1/4 cup olive oil', '2 cups water'], extra: { sourceImage: PHOTO }, ...madeUp })

function suspectsOf(recipe: SavedRecipe) {
  return [...checkRecipe(recipe, 'v1').suspects.values()]
}

describe('which photos', () => {
  it('takes every page, and not the picture of the food from a website', () => {
    const pages = [PHOTO, '/protected/recipes/api/uploads/page-2.jpg']
    expect(pagePhotos(soup({ extra: { sourceImage: PHOTO, sourcePages: pages } }))).toEqual(pages)
    expect(pagePhotos(soup())).toEqual([PHOTO])
    expect(pagePhotos(soup({ extra: { sourceImage: PHOTO, sourceUrl: 'https://example.com/a' } }))).toEqual([])
    expect(pagePhotos(soup({ extra: { sourceImage: 'javascript:alert(1)' } }))).toEqual([])
    expect(pagePhotos(soup({ extra: { images: [PHOTO] } }))).toEqual([PHOTO])
  })

  it('opens saved files and very old photos kept in the recipe, and nothing that isn’t a picture', async () => {
    const downloadFile = vi.fn(async () => JPEG.buffer as ArrayBuffer)
    expect(await openPhoto({ downloadFile }, 'bucket', PHOTO)).toMatchObject({ mimeType: 'image/jpeg' })
    expect(downloadFile).toHaveBeenCalledWith('bucket', 'page-1.jpg')
    const inline = `data:image/jpeg;base64,${btoa(String.fromCharCode(...JPEG))}`
    expect(await openPhoto({ downloadFile }, 'bucket', inline)).toMatchObject({ mimeType: 'image/jpeg', bytes: JPEG })
    expect(photoAddresses(soup({ extra: { sourceImage: inline } }))[0]).toMatch(/\/api\/amounts\/photo\?id=soup&page=0$/)
    const page = { downloadFile: async () => new TextEncoder().encode('<html>').buffer as ArrayBuffer }
    expect(await openPhoto(page, 'bucket', PHOTO)).toBeNull()
    expect(await openPhoto({ downloadFile }, 'bucket', '/protected/recipes/api/uploads/..%2Fsecret')).toBeNull()
  })
})

describe('comparing two readings', () => {
  const recipe = soup()
  const [salt] = suspectsOf(recipe)
  const compare = (list: string[], found: string[], of = salt, rows = recipe.ingredients!) =>
    compareReading(of, { list, found }, rows)

  it.each([
    ['was', ['1½ tsp salt', '¼ cup olive oil'], ['1 1/2 teaspoons salt']],
    ['now', ['½ tsp salt', '¼ cup olive oil'], ['1/2 teaspoon salt']],
    ['other', ['2 tsp salt'], ['2 teaspoons salt']],
    ['unsure', ['½ tsp salt'], ['1½ tsp salt']],
    ['unsure', ['2 tsp salt'], ['3 tsp salt']],
    ['unsure', ['[?] tsp salt'], ['1½ tsp salt']],
    ['unsure', ['¼ cup olive oil'], ['1½ tsp salt']],
    ['missing', ['¼ cup olive oil'], []],
  ])('%s', (says, list, found) => expect(compare(list, found).says).toBe(says))

  it('shows both readings when they differ', () => {
    expect(compare(['½ tsp salt'], ['1½ tsp salt'])).toEqual({
      says: 'unsure', lines: ['1½ tsp salt'], second: ['½ tsp salt'],
    })
  })

  it('does not take the recipe’s other line of salt for this one', () => {
    const two = soup({ lines: ['1/2 tsp salt', '2 tsp salt', '1 cup rice'] })
    const [first] = suspectsOf(two)
    const page = ['½ tsp salt', '2 tsp salt']
    expect(compare(page, page, first, two.ingredients!).says).toBe('now')
  })

  it('reads the number of cans', () => {
    const cans = soup({ lines: ['2 28-ounce cans tomatoes'] })
    const page = ['2 (28-ounce) cans tomatoes']
    expect(compare(page, page, suspectsOf(cans)[0], cans.ingredients!).says).toBe('was')
  })

  it('never gives an amount away in its question', () => {
    const recipe = soup({
      rows: ['1/2 teaspoon fine sea salt', '1/2 cup cane sugar, plus 2 tablespoons for topping'].map((line) => ({
        name: line, amount: '½', quantity: 0.5, original: line,
      })),
    })
    const hints = suspectsOf(recipe).map(foodHint)
    expect(hints).toEqual(['fine sea salt', 'cane sugar, for topping'])
    expect(suspectsOf(soup({ lines: ['2 28-ounce cans tomatoes'] })).map(foodHint)).toEqual(['tomatoes'])
  })
})

describe('reading with Google’s AI', () => {
  /** A Firestore with versions, and a Google that answers with what is given. */
  function setUp(recipe: SavedRecipe, answer: (model: string) => unknown, spentUsd = 0) {
    let doc: { json: string; version: number } | null = spentUsd
      ? { json: JSON.stringify({ spentUsd }), version: 1 }
      : null
    const written: string[] = []
    const db = {
      getDocumentWithVersion: async () => doc && { data: { json: doc.json }, updateTime: `v${doc.version}` },
      updateDocumentIfUnchanged: async (collection: string, _: string, data: { json: string }, version: string | null) => {
        if ((doc ? `v${doc.version}` : null) !== version) throw new FirestoreVersionConflictError()
        written.push(collection)
        doc = { json: data.json, version: (doc?.version ?? 0) + 1 }
      },
      downloadFile: async () => JPEG.buffer,
    } as unknown as FirebaseRestService
    const generateContent = vi.fn(async ({ model }: { model: string; contents: unknown }) => {
      const given = answer(model)
      if (given instanceof Error) throw given
      return {
        text: typeof given === 'string' ? given : JSON.stringify(given),
        usageMetadata: { promptTokenCount: 2_640, candidatesTokenCount: 100, thoughtsTokenCount: 100 },
      }
    })
    const keys = checkRecipe(recipe, 'v1').view.findings.map(({ key }) => key)
    const read = (some = keys) =>
      readRecipePhotos({ db, familyId: 'fam' }, { data: recipe, updateTime: 'v1' }, some, {
        apiKey: 'key',
        bucketName: 'bucket',
        createGemini: async () => ({ models: { generateContent } }) as unknown as GoogleGenAI,
      })
    return { read, keys, generateContent, written, spent: () => JSON.parse(doc!.json).spentUsd as number }
  }
  const good = (model: string) =>
    model.includes('lite')
      ? { lines: ['1½ tsp salt', '¼ cup olive oil', '2 cups water'] }
      : { foods: [{ number: 1, lines: ['1½ tsp salt'] }, { number: 2, lines: ['¼ cup olive oil'] }] }

  it('asks two models without naming an amount, and pays once', async () => {
    const { read, keys, generateContent, written, spent } = setUp(soup(), good)
    const result = await read()
    expect(result).toMatchObject({
      status: 'read',
      readings: { [keys[0]]: { says: 'was', lines: ['1½ tsp salt'] }, [keys[1]]: { says: 'now' } },
    })
    expect(new Set(generateContent.mock.calls.map(([{ model }]) => model)).size).toBe(2)
    const questions = JSON.stringify(generateContent.mock.calls.map(([{ contents }]) => contents))
    expect(questions).toContain('1. salt')
    expect(questions).not.toMatch(/1\/2|½|1\/4|¼|1\.5|0\.5/)
    expect(spent()).toBeCloseTo((2_640 * 1.8 + 200 * 10) / 1_000_000, 6)
    // Only its own document, never a recipe.
    expect(new Set(written)).toEqual(new Set(['amount_readings']))

    await read()
    expect(generateContent).toHaveBeenCalledTimes(2)
  })

  it('never starts a reading that could go over $1', async () => {
    const { read, generateContent } = setUp(soup(), good, 1 - mostItCanCost(1) / 2)
    expect(await read()).toMatchObject({ status: 'limit', readings: {} })
    expect(generateContent).not.toHaveBeenCalled()
  })

  it('reads a recipe once when two phones ask at the same time', async () => {
    const { read, generateContent } = setUp(soup(), good)
    const both = await Promise.all([read(), read()])
    expect(both.map(({ status }) => status)).toContain('read')
    expect(generateContent).toHaveBeenCalledTimes(2)
  })

  it('keeps nothing from a failed reading, and counts only what was paid', async () => {
    const { read, spent } = setUp(soup(), (model) =>
      model.includes('lite') ? good(model) : Object.assign(new Error('busy'), { status: 503 }),
    )
    expect(await read()).toMatchObject({ status: 'failed', readings: {} })
    expect(spent()).toBeCloseTo((2_640 * 0.3 + 200 * 2.5) / 1_000_000, 6)
  })

  it('keeps the money set aside when it can’t know the bill', async () => {
    const { read, spent } = setUp(soup(), () => new DOMException('timed out', 'TimeoutError') as unknown as Error)
    await read()
    expect(spent()).toBeCloseTo(mostItCanCost(1), 6)
  })

  it('tries again in less detail when a model doesn’t offer the finest', async () => {
    let calls = 0
    const { read, generateContent } = setUp(soup(), (model) =>
      calls++ < 2 ? Object.assign(new Error('level'), { status: 400 }) : good(model),
    )
    expect(await read()).toMatchObject({ status: 'read' })
    expect(generateContent).toHaveBeenCalledTimes(4)
  })
})
