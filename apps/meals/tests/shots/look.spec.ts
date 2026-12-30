import { test, type Page } from '@playwright/test'
import fs from 'node:fs'
import { authenticateTestMember, MEALS_BASE } from '../e2e/helpers'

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
    for (const el of document.querySelectorAll<HTMLElement>('main *, header *, nav *')) {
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
const jump = (page: Page, sel: string) => page.evaluate((s) => window.scrollTo({ top: document.querySelector(s)!.getBoundingClientRect().top + scrollY - 60, behavior: 'instant' }), sel)

const SIZES = { phone: [390, 844], small: [360, 780], fold: [732, 850], tablet: [1100, 800] } as const
for (const [size, [width, height]] of Object.entries(SIZES)) {
  for (const colorScheme of ['light', 'dark'] as const) {
    if (colorScheme === 'dark' && (size === 'small' || size === 'tablet')) continue
    test.describe(`${size} ${colorScheme}`, () => {
      test.use({ viewport: { width, height }, colorScheme })
      const n = `${size}-${colorScheme}`
      const shot = (page: Page, name: string, fullPage = false) => page.screenshot({ path: `${OUT}/${n}-${name}.png`, fullPage })
      test('recipe', async ({ page }) => {
        await authenticateTestMember(page.context())
        await page.route('**/api/uploads/**', (r) => r.fulfill({ path: `tests/shots/${/2\.png/.test(r.request().url()) ? 'b' : 'a'}.jpg` }))
        await page.goto(`${MEALS_BASE}/recipes/recipe-potpie`)
        await page.getByRole('heading', { level: 1 }).waitFor()
        await page.evaluate(() => document.fonts.ready)
        await shot(page, 'pie-top'); await audit(page, `${n}-pie`)
        await page.getByRole('button', { name: 'Loved it' }).click()
        for (const x of [/yellow onion/, /carrots/, /celery/]) await page.locator('#ingredients').getByRole('button', { name: x }).click()
        await page.locator('#instructions').getByRole('button').first().click()
        await jump(page, '#ingredients'); await page.waitForTimeout(200); await shot(page, 'pie-ingredients')
        await jump(page, '#instructions'); await page.waitForTimeout(200); await shot(page, 'pie-steps')
        await page.evaluate(() => scrollTo(0, 1e6)); await page.waitForTimeout(200); await shot(page, 'pie-end')
        await page.evaluate(() => scrollTo(0, 0))
        await page.getByRole('button', { name: 'Cook for one more' }).click()
        await page.getByRole('button', { name: /Add to/ }).click()
        await page.getByText(/On this week/).waitFor()
        await shot(page, 'pie-planned'); await shot(page, 'pie-full', true); await audit(page, `${n}-pie-planned`)
        await page.goto(`${MEALS_BASE}/recipes/recipe-chicken`)
        await page.getByRole('heading', { level: 1 }).waitFor()
        await page.waitForTimeout(400); await shot(page, 'chicken-top'); await shot(page, 'chicken-full', true); await audit(page, `${n}-chicken`)
        await page.getByRole('button', { name: 'Original recipe' }).click(); await page.waitForTimeout(400); await shot(page, 'original')
        await page.goto(`${MEALS_BASE}/recipes/recipe-legacy`)
        await page.getByRole('heading', { level: 1 }).waitFor(); await shot(page, 'legacy-full', true); await audit(page, `${n}-legacy`)
      })
      test('others', async ({ page }) => {
        await authenticateTestMember(page.context())
        for (const [name, path] of [['recipes', '/'], ['plan', '/plan'], ['shop', '/shop']]) {
          await page.goto(`${MEALS_BASE}${path}`); await page.getByRole('heading', { level: 1 }).first().waitFor(); await page.waitForTimeout(300); await shot(page, name)
        }
      })
    })
  }
}
