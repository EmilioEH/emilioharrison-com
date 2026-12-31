import { test, type Page } from '@playwright/test'
import fs from 'node:fs'
import { authenticateTestMember, MEALS_BASE } from '../e2e/helpers'
import { makePdf, twoColumnPie } from '../make-pdf'

const OUT = '../../look-shots'
fs.mkdirSync(OUT, { recursive: true })

async function audit(page: Page, name: string) {
  const found = await page.evaluate(() => {
    const lum = (c: number[]) => {
      const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!
    const rgba = (s: string) => { canvas.clearRect(0, 0, 1, 1); canvas.fillStyle = s; canvas.fillRect(0, 0, 1, 1); return [...canvas.getImageData(0, 0, 1, 1).data] }
    const out: string[] = []
    if (document.documentElement.scrollWidth > innerWidth) out.push(`OVERFLOW ${document.documentElement.scrollWidth}>${innerWidth}`)
    for (const el of document.querySelectorAll<HTMLElement>('main *, header *, nav *, dialog[open] *')) {
      const text = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent!.trim()).join('')
      const box = el.getBoundingClientRect()
      if (text && box.width > 2 && box.height > 2) {
        const holder = el.closest('button, li, section')
        if (holder && box.right > holder.getBoundingClientRect().right + 1) out.push(`CUT ${text.slice(0, 30)}`)
        const cs = getComputedStyle(el)
        if (parseFloat(cs.fontSize) < 15) out.push(`SMALL ${cs.fontSize} ${text.slice(0, 30)}`)
        let bg = [0, 0, 0, 0], p: HTMLElement | null = el
        while (p && bg[3] < 250) { bg = rgba(getComputedStyle(p).backgroundColor); p = p.parentElement }
        if (bg[3] >= 250) {
          const a = lum(rgba(cs.color)), b = lum(bg), c = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
          if (c < 4.5) out.push(`CONTRAST ${c.toFixed(2)} ${text.slice(0, 30)}`)
        }
      }
      if (el.matches('button, a') && box.width && (box.height < 43.5)) out.push(`TAP ${Math.round(box.width)}x${Math.round(box.height)} ${el.textContent!.trim().slice(0, 30)}`)
    }
    return [...new Set(out)]
  })
  fs.writeFileSync(`${OUT}/${name}.txt`, found.join('\n') || 'ok')
}

const TEXT = `Butter Rolls
Makes 12

3¼ cups flour
2 tsp yeast
[?] tsp salt
1 cup warm milk
6 tbsp soft butter

1. Stir the yeast into the milk.
2. Mix in the flour, salt and butter.
3. Knead for 8 minutes.`
const pdf = (buffer: Uint8Array, name: string) => ({ name, mimeType: 'application/pdf', buffer: Buffer.from(buffer) })
const SIZES = { phone: [416, 760], small: [320, 700], fold: [732, 850], wide: [1280, 800] } as const
for (const [size, [width, height]] of Object.entries(SIZES)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    if (colorScheme === 'dark' && (size === 'small' || size === 'wide')) continue
    test.describe(`${size} ${colorScheme}`, () => {
      test.use({ viewport: { width, height }, colorScheme })
      test('add', async ({ page }) => {
        const n = `${size}-${colorScheme}`
        const shot = async (name: string) => { await page.waitForTimeout(350); await page.screenshot({ path: `${OUT}/${n}-${name}.png` }); await audit(page, `${n}-${name}`) }
        await authenticateTestMember(page.context())
        await page.route('**/api/read-photos', (r) => r.fulfill({ json: { title: 'Butter Rolls', text: TEXT, problems: [{ page: 2, problem: 'blurry' }] } }))
        await page.route('**/api/uploads/**', (r) => r.fulfill({ path: 'tests/shots/rolls-1.jpg' }))
        await page.goto(`${MEALS_BASE}/`)
        await page.getByRole('button', { name: 'Add recipe' }).click()
        const add = page.getByRole('dialog', { name: 'Add a recipe' })
        await shot('link')
        await add.getByRole('button', { name: 'PDF', exact: true }).click(); await shot('pdf')
        await add.getByLabel('Choose a PDF').setInputFiles(pdf(makePdf(['picture']), 'scan.pdf')); await add.getByRole('alert').waitFor(); await shot('pdf-scan')
        await add.getByLabel('Choose a PDF').setInputFiles(pdf(twoColumnPie(), 'Chicken pot pie.pdf')); await add.getByLabel('Name').waitFor(); await shot('pdf-read')
        await add.getByLabel("Where it's from").scrollIntoViewIfNeeded(); await shot('pdf-read-end')
        await add.getByRole('button', { name: 'Photo', exact: true }).click(); await shot('photo')
        await add.getByLabel('Choose photos').setInputFiles(['tests/shots/rolls-1.jpg', 'tests/shots/rolls-2.jpg']); await add.getByRole('img', { name: 'Page 2' }).waitFor(); await shot('photo-picked')
        await add.getByRole('button', { name: 'Read the 2 photos' }).click(); await add.getByLabel('Name').waitFor(); await shot('photo-read')
        await add.getByLabel("Where it's from").scrollIntoViewIfNeeded(); await shot('photo-read-end')
      })
    })
  }
}

