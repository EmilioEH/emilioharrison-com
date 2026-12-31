import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Row } from './amount-check.svelte'
import { fileTitle, makePhotoPack } from './photo-pack'
import type { Fix } from './types'
import { makeZip } from './zip'

/** Reads a zip back through its directory, the way other programs do. */
async function unzip(blob: Blob): Promise<Record<string, Uint8Array>> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  const view = new DataView(bytes.buffer)
  const end = bytes.length - 22
  expect(view.getUint32(end, true)).toBe(0x06054b50)
  const files: Record<string, Uint8Array> = {}
  let at = view.getUint32(end + 16, true)
  for (let i = 0; i < view.getUint16(end + 10, true); i++) {
    expect(view.getUint32(at, true)).toBe(0x02014b50)
    const [size, nameLength, local] = [view.getUint32(at + 20, true), view.getUint16(at + 28, true), view.getUint32(at + 42, true)]
    const name = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + nameLength))
    expect(view.getUint32(local, true)).toBe(0x04034b50)
    const start = local + 30 + view.getUint16(local + 26, true)
    files[name] = bytes.slice(start, start + size)
    at += 46 + nameLength
  }
  return files
}

const row = (recipeId: string, title: string, food: string, photos: string[], extra: Partial<Row> = {}): Row => ({
  key: `${recipeId}_${food}`, recipeId, food, now: '½ tsp', was: '1½ tsp', level: 'unclear', fits: false, askWeb: false,
  reasons: ['The shopping details say ½ tsp.'], line: `1/2 tsp ${food}`, steps: [`Step 2: Add the ${food}.`],
  recipe: { id: recipeId, title, version: 'v', findings: [], right: 0, rare: 0, unread: [], isNewer: false, photos },
  isAgainstPhoto: false, hasNoSource: false, ...extra,
})
const fix: Fix = {
  id: 'f', recipeId: 'z', title: 'Made-up tacos', fixedAt: '2026-12-31T03:50:00.000Z', notInFormatted: [],
  items: [{ food: 'cumin', now: '½ tsp', was: '1½ tsp' }],
}
const photo = (size: number) => new Response(new Uint8Array(size).fill(7), { headers: { 'content-type': 'image/jpeg' } })
const pack = (rows: Row[], maxBytes?: number) =>
  makePhotoPack({ rows, fixes: [fix], unread: [] }, () => {}, { pauseMs: 0, ...(maxBytes ? { maxBytes } : {}) })

afterEach(() => vi.unstubAllGlobals())

describe('the file with the photos', () => {
  it('makes a zip with the right checksum', async () => {
    const zip = makeZip([{ name: 'é.txt', bytes: new TextEncoder().encode('123456789') }])
    expect(new DataView(await zip.arrayBuffer()).getUint32(14, true)).toBe(0xcbf43926)
    expect(new TextDecoder().decode((await unzip(zip))['é.txt'])).toBe('123456789')
  })

  it('has every page once, named after its recipe, and a list with all that is known', async () => {
    const fetched = vi.fn(async () => photo(100))
    vi.stubGlobal('fetch', fetched)
    const soup = ['/a/1', '/a/2']
    const { files, photos, missing } = await pack([
      row('a', 'Mom’s Jalapeño & Lime Soup', 'salt', soup, { choice: 'leave' }),
      row('a', 'Mom’s Jalapeño & Lime Soup', 'pepper', soup),
      row('b', 'Pie', 'sugar', [], { recipe: { ...row('b', 'Pie', '', []).recipe, sourceUrl: 'https://example.com/pie' } }),
      row('c', 'Bread', 'yeast', [], { steps: [] }),
    ])
    expect(fetched).toHaveBeenCalledTimes(2)
    expect({ photos, missing, names: files.map(({ name }) => name) }).toEqual({ photos: 2, missing: [], names: ['our-table-photos.zip'] })
    const { 'list.txt': list, ...pages } = await unzip(files[0].blob)
    expect(Object.keys(pages)).toEqual(['01 Moms Jalapeno and Lime Soup - page 1.jpg', '01 Moms Jalapeno and Lime Soup - page 2.jpg'])
    const text = new TextDecoder().decode(list)
    for (const part of [
      '4 amounts to check, in 3 recipes', 'Photo: 01 Moms Jalapeno and Lime Soup - page 2.jpg', 'Saved line: 1/2 tsp salt',
      'Saved amount: ½ tsp', 'Suspected amount: 1½ tsp', 'Answer on the page: Leave it', 'Step 2: Add the salt.',
      'Web page: https://example.com/pie', 'No photo and no web page.', 'No step names it.',
      'Corrected on the page already: 1', 'Made-up tacos: cumin: ½ tsp became 1½ tsp (2026-12-31)',
    ]) expect(text).toContain(part)
  })

  it('splits into numbered files that each fit, and keeps the pages of a recipe together', async () => {
    vi.stubGlobal('fetch', async () => photo(10_000))
    const rows = ['a', 'b', 'c'].map((id) => row(id, `Recipe ${id}`, 'salt', [`/${id}/1`, `/${id}/2`]))
    const { files } = await pack(rows, 45_000)
    expect(files.map(({ name }) => name)).toEqual(['our-table-photos-1-of-2.zip', 'our-table-photos-2-of-2.zip'])
    expect(files.every(({ blob }) => blob.size <= 45_000)).toBe(true)
    const names = await Promise.all(files.map(async ({ blob }) => Object.keys(await unzip(blob))))
    expect(names.map((some) => some.map((name) => name.slice(0, 2)))).toEqual([['li', '01', '01', '02', '02'], ['li', '03', '03']])
  })

  it('says which photo is missing, and never takes an error page for a photo', async () => {
    vi.stubGlobal('fetch', async (address: string) =>
      address === '/gone' ? new Response('no', { status: 404 }) : address === '/login' ? new Response('<html>', { headers: { 'content-type': 'text/html' } }) : photo(10),
    )
    const { missing, photos, files } = await pack([row('a', 'A', 'x', ['/gone']), row('b', 'B', 'y', ['/login']), row('c', 'C', 'z', ['/ok'])])
    expect({ missing, photos }).toEqual({ missing: ['A', 'B'], photos: 1 })
    expect(new TextDecoder().decode((await unzip(files[0].blob))['list.txt'])).toContain('Photo: could not be fetched')
  })

  it('makes names every phone takes', () => {
    expect(fileTitle('Beef | Kenji\'s: "Best" / <hot>?')).toBe('Beef Kenjis Best hot')
    expect(fileTitle('???')).toBe('Recipe')
  })
})
