import { describe, expect, it, vi } from 'vitest'
import { makePdf, twoColumnPie, type PdfWord } from '../../../tests/make-pdf'
import { MAX_PDF_MB, readPdf } from './read-pdf'

vi.mock('$app/environment', () => ({ browser: false }))

const load = async () => ({ pdfjs: await import('pdfjs-dist/legacy/build/pdf.mjs') })
const read = (data: BlobPart) => readPdf(new Blob([data]), load)
const words = (lines: Array<[string, number, number, number?]>): PdfWord[] =>
  lines.map(([text, x, y, size]) => ({ text, x, y, ...(size ? { size } : {}) }))

/** One line of text, locked with the password "open sesame". */
const LOCKED = 'JVBERi0xLjMKJZOMi54gUmVwb3J0TGFiIEdlbmVyYXRlZCBQREYgZG9jdW1lbnQgKG9wZW5zb3VyY2UpCjEgMCBvYmoKPDwKL0YxIDIgMCBSCj4+CmVuZG9iagoyIDAgb2JqCjw8Ci9CYXNlRm9udCAvSGVsdmV0aWNhIC9FbmNvZGluZyAvV2luQW5zaUVuY29kaW5nIC9OYW1lIC9GMSAvU3VidHlwZSAvVHlwZTEgL1R5cGUgL0ZvbnQKPj4KZW5kb2JqCjMgMCBvYmoKPDwKL0NvbnRlbnRzIDggMCBSIC9NZWRpYUJveCBbIDAgMCAyMDAgMjAwIF0gL1BhcmVudCA3IDAgUiAvUmVzb3VyY2VzIDw8Ci9Gb250IDEgMCBSIC9Qcm9jU2V0IFsgL1BERiAvVGV4dCAvSW1hZ2VCIC9JbWFnZUMgL0ltYWdlSSBdCj4+IC9Sb3RhdGUgMCAvVHJhbnMgPDwKCj4+IAogIC9UeXBlIC9QYWdlCj4+CmVuZG9iago0IDAgb2JqCjw8Ci9QYWdlTW9kZSAvVXNlTm9uZSAvUGFnZXMgNyAwIFIgL1R5cGUgL0NhdGFsb2cKPj4KZW5kb2JqCjUgMCBvYmoKPDwKL0F1dGhvciAoLmJcMjAxXDM2MTtKXDI2MEtcMjY1KSAvQ3JlYXRpb25EYXRlIChcMDEzNlwzMzRcMjU3cFwwMjFcMzU2XDAxNFwzNjU8OWtcMDEwIk9cMzI2XDAwMFwwMzY2XDIzMlwzMjdTXDI2MykgL0NyZWF0b3IgKC5iXDIwMVwzNjE7SlwyNjBLXDI2NSkgL0tleXdvcmRzICgpIC9Nb2REYXRlIChcMDEzNlwzMzRcMjU3cFwwMjFcMzU2XDAxNFwzNjU8OWtcMDEwIk9cMzI2XDAwMFwwMzY2XDIzMlwzMjdTXDI2MykgL1Byb2R1Y2VyIChcMDM1aVwyMzZcMzYwMFNcMjIzX1wyNDQtWVwwMzZ8NjJcMjE1SVxcZ1wzMTdcMjM2Q1wyNzEmXDAwNVwyMzUmXDAxNFwzMTIsdVwyNDRcMjU2XDIyNlwzMDU7KSAKICAvU3ViamVjdCAoOmJcMjM1XDM1NydEXDI2NlhcMjU3aG0pIC9UaXRsZSAoOmJcMjMyXDM2NjZLXDI3MlopIC9UcmFwcGVkIC9GYWxzZQo+PgplbmRvYmoKNiAwIG9iago8PAovRmlsdGVyIC9TdGFuZGFyZCAvTyA8Mjk1ODE1MDk2MjkwRDg5Rjg4MUFEODUwMDg0MEJDQTc3RkFCOUU5MDI3NjIxRDFCMEFGNEE2RDYyMkE2RjlBRj4gL1AgLTQgL1IgMiAvVSA8MEM1N0I5QjY3MEI5NUQxRjA3OTkwRDE3ODMwMkFENEUxNURBMUY3M0I5MTE1OTk5OUY4MDlEOTVGN0FDOTY5Rj4gL1YgMQo+PgplbmRvYmoKNyAwIG9iago8PAovQ291bnQgMSAvS2lkcyBbIDMgMCBSIF0gL1R5cGUgL1BhZ2VzCj4+CmVuZG9iago4IDAgb2JqCjw8Ci9GaWx0ZXIgWyAvQVNDSUk4NURlY29kZSAvRmxhdGVEZWNvZGUgXSAvTGVuZ3RoIDEwMQo+PgpzdHJlYW0KF02IXOreL5B3O+tTUrFTyZCr3dkaoQH4DL0eSkUrj4aUjl/UMgfm4XrA0NxnOeS8+0VvQq1KEEsRyn7EX1TwiTu8MvC57Q1WdQVikuRKjoHeLePPsmn3maI9osa2lNMk+N0oJGllbmRzdHJlYW0KZW5kb2JqCnhyZWYKMCA5CjAwMDAwMDAwMDAgNjU1MzUgZiAKMDAwMDAwMDA2MSAwMDAwMCBuIAowMDAwMDAwMDkyIDAwMDAwIG4gCjAwMDAwMDAxOTkgMDAwMDAgbiAKMDAwMDAwMDM5MiAwMDAwMCBuIAowMDAwMDAwNDYwIDAwMDAwIG4gCjAwMDAwMDA5MDMgMDAwMDAgbiAKMDAwMDAwMTA5OCAwMDAwMCBuIAowMDAwMDAxMTU3IDAwMDAwIG4gCnRyYWlsZXIKPDwKL0VuY3J5cHQgNiAwIFIKL0lEIApbPDFjZDEwYmRiMjdjZTZkNjg1NjdkOTMxZWYyODMzNjA4PjwxY2QxMGJkYjI3Y2U2ZDY4NTY3ZDkzMWVmMjgzMzYwOD5dCiUgUmVwb3J0TGFiIGdlbmVyYXRlZCBQREYgZG9jdW1lbnQgLS0gZGlnZXN0IChvcGVuc291cmNlKQoKL0luZm8gNSAwIFIKL1Jvb3QgNCAwIFIKL1NpemUgOQo+PgpzdGFydHhyZWYKMTM0OAolJUVPRgo='

describe('readPdf', () => {
  it('keeps two columns of ingredients apart and leaves the page number out', async () => {
    const recipe = await read(twoColumnPie())

    expect(recipe.title).toBe('Chicken Pot Pie')
    expect(recipe.picturePages).toEqual([])
    expect(recipe.text.replace(/\n+/g, '\n').split('\n')).toEqual([
      'SUNDAY DINNER',
      'Chicken Pot Pie',
      'Ingredients',
      'FILLING',
      '2 lb chicken thighs, cut into bite-size pieces',
      '1½ tbsp olive oil',
      '¾ tsp kosher salt',
      'DOUGH',
      '3 cups all-purpose flour',
      '1 cup cold butter',
      '¼ cup ice water',
      'Steps',
      '1. Brown the chicken in the olive oil for 8 minutes.',
      '2. Rub the butter into the flour, then stir in the water.',
      '3. Fill the dough and bake at 400°F for 45 minutes.',
      'FOR TWO PIES',
      '6 cups all-purpose flour, 2 cups cold butter',
    ])
    // A heading starts a new part, so the original is easy to read.
    expect(recipe.text).toContain('¾ tsp kosher salt\n\nDOUGH\n3 cups')
  })

  it('pulls columns apart when the PDF goes across the page, one row at a time', async () => {
    const rows: Array<[string, string]> = [
      ['FILLING', 'DOUGH'],
      ['2 lb chicken', '3 cups flour'],
      ['1 tsp salt', '1 cup butter'],
      ['1 bay leaf', 'salt and pepper to taste'],
    ]
    const { text } = await read(
      makePdf([
        rows.flatMap(([left, right], i) =>
          words([
            [left, 60, 700 - i * 20],
            [right, 330, 700 - i * 20],
          ]),
        ),
      ]),
    )
    expect(text.replace(/\n+/g, '\n')).toBe(
      'FILLING\n2 lb chicken\n1 tsp salt\n1 bay leaf\nDOUGH\n3 cups flour\n1 cup butter\nsalt and pepper to taste',
    )
  })

  it('keeps an amount next to its ingredient when they are printed as a table', async () => {
    const { text } = await read(
      makePdf([
        words([
          ['2 cups', 60, 700],
          ['flour', 160, 700],
          ['1½ cups', 60, 680],
          ['buttermilk', 160, 680],
          ['2', 60, 660],
          ['large eggs', 160, 660],
          ['salt', 60, 640],
          ['1 tsp', 160, 640],
        ]),
      ]),
    )
    expect(text.split('\n')).toEqual([
      '2 cups flour',
      '1½ cups buttermilk',
      '2 large eggs',
      'salt 1 tsp',
    ])
  })

  it('reads a small raised fraction as one and a half, not eleven halves', async () => {
    const { text } = await read(
      makePdf([
        words([
          ['1', 60, 700, 12],
          ['1/2', 67, 704, 7],
          ['cups of flour, sifted twice', 82, 700, 12],
        ]),
      ]),
    )
    expect(text).toBe('1 1/2 cups of flour, sifted twice')
  })

  it('does not run one ingredient into the next in a list without space between the lines', async () => {
    const list = [
      '1 cup red lentils, rinsed and picked over well',
      '2 tbsp olive oil',
      '1 yellow onion, chopped',
    ]
    const { text } = await read(makePdf([words(list.map((t, i) => [t, 60, 700 - i * 13]))]))
    expect(text.split('\n')).toEqual(list)
  })

  it('says which pages are pictures when the others have words', async () => {
    const recipe = await read(
      makePdf([words([['Rolls with 2 cups of flour and warm milk', 60, 700]]), 'picture']),
    )
    expect(recipe.picturePages).toEqual([2])
    expect(recipe.text).toBe('Rolls with 2 cups of flour and warm milk')
  })

  describe('says plainly what is wrong with a PDF it cannot use', () => {
    const pie = twoColumnPie()
    it.each<[string, () => BlobPart, RegExp]>([
      ['a scan', () => makePdf(['picture']), /picture of a recipe/],
      ['locked', () => Uint8Array.from(atob(LOCKED), (c) => c.charCodeAt(0)), /locked with a password/],
      ['cut off halfway', () => pie.slice(0, pie.length / 3), /damaged/],
      ['another kind of file', () => 'Just a note about soup', /isn't a PDF/],
      ['a whole cookbook', () => makePdf(Array(21).fill(words([['Soup', 60, 700]]))), /21 pages/],
    ])('%s', async (_, make, message) => {
      vi.spyOn(console, 'warn').mockImplementation(() => {})
      await expect(read(make())).rejects.toThrow(message)
    })

    it('too big, without opening it', async () => {
      const big = { size: (MAX_PDF_MB + 9) * 1024 * 1024 } as Blob
      await expect(readPdf(big, load)).rejects.toThrow(/too big \(34 MB\)/)
    })

    it('no connection to fetch the reader', async () => {
      const offline = () => Promise.reject(new TypeError('Failed to fetch'))
      await expect(readPdf(new Blob([pie]), offline)).rejects.toThrow(/Check your connection/)
    })
  })
})
