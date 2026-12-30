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
      test('nophotos', async ({ page }) => {
        await authenticateTestMember(page.context())
        await page.addInitScript(() => { (globalThis as any).__demo = true })
        await page.route('**/api/uploads/**', (r) => r.fulfill({ status: 500, body: 'no' }))
        page.setDefaultTimeout(8000)
        await page.goto(`${MEALS_BASE}/`); await page.getByRole('heading', { name: 'Recipes', level: 1 }).first().waitFor()
        await page.getByRole('status').filter({ hasText: /\d+ recipes/ }).first().waitFor()
        await page.waitForTimeout(600); await shot(page, 'nophoto-recipes')
        await page.goto(`${MEALS_BASE}/recipes/recipe-chicken`); await page.getByRole('heading', { level: 1 }).waitFor()
        await page.waitForTimeout(600); await shot(page, 'nophoto-recipe')
        await page.getByRole('link', { name: 'Edit', exact: true }).click(); await page.waitForTimeout(600); await shot(page, 'nophoto-edit')
      })
      test('screens', async ({ page }) => {
        test.setTimeout(150_000)
        await authenticateTestMember(page.context())
        await page.addInitScript(() => { (globalThis as any).__demo = true })
        await page.route('**/api/uploads/**', (r) => { const m = /demo-(\w+)\.png/.exec(r.request().url()); return r.fulfill({ path: `tests/shots/${m ? `demo-${m[1]}` : 'a'}.jpg` }) })
        const snap = async (name: string, full = false) => { await page.waitForTimeout(250); await shot(page, name, full); await audit(page, `${n}-${name}`) }
        const btns = (name: string | RegExp) => page.locator('dialog[open], body:not(:has(dialog[open]))').getByRole('button', { name })
        const btn = (name: string | RegExp) => btns(name).first()
        const failed: string[] = []
        const part = async (what: string, run: () => Promise<void>) => { try { await run() } catch (e) { failed.push(`${what}: ${String(e).slice(0, 400)}`); await shot(page, `FAILED-${what}`); await page.keyboard.press('Escape') } }
        page.setDefaultTimeout(6000)
        const tab = (name: string) => page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name, exact: true }).click()
        const h1 = (name: string) => page.getByRole('heading', { name, level: 1 }).first().waitFor()
        await page.goto(`${MEALS_BASE}/`); await h1('Recipes'); await page.getByRole('status').filter({ hasText: /\d+ recipes/ }).first().waitFor()
        await page.evaluate(() => document.fonts.ready)
        await snap('recipes-start')
        await part('1', async () => {
          await btn(/Change the week/).click(); await snap('week'); await btn(/^Next week/).click()
        })
        await part('2', async () => {
          for (const t of ['Honey Mustard Salmon', 'Skillet Lemon Herb Chicken with Potatoes and Olives', 'Coconut Chickpea Curry']) await btn(`Add ${t} to next week`).click()
        })
        const quick = page.getByRole('group', { name: 'Quick filters' })
        await part('3', async () => {
          await quick.getByRole('button', { name: '20 min or less' }).click(); await quick.getByRole('button', { name: /^Chicken/ }).click(); await quick.getByRole('button', { name: /^Fish/ }).click()
        })
        await part('4', async () => {
          await snap('recipes'); await snap('recipes-full', true)
        })
        await part('5', async () => {
          await btn(/^Filters$/).click(); await snap('filters'); await btn(/^Show \d/).click(); await snap('recipes-after')
        })
        await part('6', async () => {
          await btn(/^Clear$/).click(); await page.locator('#recipe-search').fill('okra'); await snap('nomatch'); await btn('Clear the search').click()
        })
        await part('7', async () => {
          await btn('Add recipe').click(); await snap('add'); await btn('Paste it').click(); await snap('add-paste'); await btn('Type it').click(); await btn('Times and other').click(); await snap('add-type')
        })
        await part('8', async () => {
          await page.keyboard.press('Escape')
        })
        await part('9', async () => {
          await tab('Plan'); await h1('Plan'); await btn(/^Honey Mustard Salmon: any/).click(); await snap('dinner'); await btn('Monday').click(); await btn('Cook for one more').click(); await snap('dinner-set'); await btn('Done').click()
        })
        await part('10', async () => {
          await btn(/^Skillet Lemon.*: any/).click(); await btn('Wednesday').click(); await btn('Done').click(); await snap('plan')
        })
        await part('11', async () => {
          await tab('Shop'); await h1('Shop'); await page.getByRole('region', { name: 'Produce' }).waitFor(); await page.getByRole('region', { name: 'Produce' }).getByRole('button').first().click(); await snap('shop'); await snap('shop-full', true)
        })
        await part('12', async () => {
          await btn('Add an item').click(); await snap('add-item'); await page.locator('#item-name').fill('paper towels'); await btn('Add to the list').click(); await snap('add-item-done'); await btn('Done').click()
        })
        await part('13', async () => {
          if (await btns(/Check the pantry first/).count()) {
          await btn(/Check the pantry first/).click(); await btn('Have it').click(); await btns('Need it').nth(1).click(); await snap('pantry'); await btn(/Have the rest/).click(); await snap('pantry-done'); await btn('Back to the list').click(); await snap('shop-after', true)
        }
        })
        await part('14', async () => {
          await btn('Settings').click(); await snap('settings'); await page.locator('dialog[open]').evaluate((d) => { for (const e of [d, ...d.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY === 'auto') e.scrollTop = 700 }); await snap('settings-mid'); await btn('Close').click()
        })
        await part('15', async () => {
          await tab('Recipes'); await page.getByRole('link', { name: /Nana’s/ }).click(); await h1('Nana’s White Bean Chili'); await page.getByRole('link', { name: 'Edit', exact: true }).click(); await page.locator('#edit-title').waitFor(); await snap('edit')
        })
        await part('16', async () => {
          await btn(/^Ingredients/).click(); await snap('edit-ingredients'); await btn(/^Instructions/).click(); await snap('edit-steps')
        })
        await part('17', async () => {
          await page.getByRole('link', { name: 'Cancel' }).click(); await page.goto(`${MEALS_BASE}/plan`); await h1('Plan'); await snap('plan-empty'); await tab('Shop'); await h1('Shop'); await snap('shop-empty')
        })
        if (failed.length) throw new Error(failed.join('\n'))
      })
      test('sign in', async ({ page }) => {
        await page.goto(`${MEALS_BASE}/`); await page.getByRole('button', { name: /Sign in/ }).waitFor(); await page.waitForTimeout(400)
        await shot(page, 'signin'); await audit(page, `${n}-signin`)
      })
    })
  }
}
