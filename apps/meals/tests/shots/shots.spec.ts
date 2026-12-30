import { test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { authenticateTestMember, MEALS_BASE, navigatePrimaryTab, openLibrary } from '../e2e/helpers'

const OUT = '../../shots'
mkdirSync(OUT, { recursive: true })

const DISH: Record<string, [string, string, string, string]> = {
  chicken: ['#8a5a34', '#d99a48', '#f2d27a', '#6f8f45'], pie: ['#4d6b52', '#d8a04e', '#b9742c', '#f0d9a0'],
  tacos: ['#a34a2c', '#e8c069', '#3b2a22', '#7fa04a'], salmon: ['#39544a', '#e98c63', '#f2c04b', '#6f9250'],
  ragu: ['#6b4a35', '#ecd28f', '#8f2f1c', '#f3ead2'], soup: ['#c9a66b', '#d1472a', '#f3dfae', '#4f7f3f'],
  curry: ['#36575a', '#e5a63a', '#f1dfb1', '#5f8f45'], meatballs: ['#7c5b45', '#f0dda6', '#7a3f25', '#5f8a42'],
  shrimp: ['#3f5a66', '#f5efdc', '#ee8f62', '#6f9a49'], pancakes: ['#7b8f98', '#e3ad5c', '#f7e3a8', '#7a2f45'],
  stirfry: ['#4b4038', '#b06a3f', '#4f8a3c', '#e6d3a0'],
}
function dish(key: string): string {
  const [table, food, accent, herb] = DISH[key] ?? DISH.chicken
  let bits = ''
  let r = 7
  const rnd = () => ((r = (r * 48271) % 2147483647) / 2147483647)
  for (let i = 0; i < 46; i++) {
    const a = rnd() * 6.283, d = Math.sqrt(rnd()) * 150
    const c = [accent, herb, food, accent][i % 4]
    bits += `<ellipse cx="${400 + Math.cos(a) * d}" cy="${250 + Math.sin(a) * d}" rx="${12 + rnd() * 26}" ry="${8 + rnd() * 15}" fill="${c}" transform="rotate(${rnd() * 180} ${400 + Math.cos(a) * d} ${250 + Math.sin(a) * d})"/>`
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500" width="800" height="500"><rect width="800" height="500" fill="${table}"/><ellipse cx="410" cy="268" rx="232" ry="222" fill="#00000040"/><circle cx="400" cy="250" r="222" fill="#f4efe4"/><circle cx="400" cy="250" r="190" fill="#e6dece"/><circle cx="400" cy="250" r="176" fill="${food}"/>${bits}</svg>`
}

async function prep(page: Page) {
  await page.route('**/api/uploads/fixture-*', (route) => {
    const key = /fixture-([a-z]+)/.exec(route.request().url())?.[1] ?? 'chicken'
    return route.fulfill({ contentType: 'image/svg+xml', body: dish(key) })
  })
}

async function measure(page: Page) {
  return page.evaluate(() => {
    const parse = (c: string) => {
      const m = c.match(/-?[\d.]+(?:e-?\d+)?/g)?.map(Number) ?? [0, 0, 0, 0]
      return c.startsWith('color(') ? [m[0] * 255, m[1] * 255, m[2] * 255, m[3] ?? 1] : [m[0], m[1], m[2], m[3] ?? 1]
    }
    const over = (f: number[], b: number[]) => [0, 1, 2].map((i) => f[i] * f[3] + b[i] * (1 - f[3])).concat(1)
    const lum = (c: number[]) => {
      const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 })
      return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]
    }
    const bgOf = (el: Element) => {
      const layers: number[][] = []
      for (let e: Element | null = el; e; e = e.parentElement) {
        const c = parse(getComputedStyle(e).backgroundColor)
        if (c[3] > 0) layers.push(c)
        if (c[3] >= 1) break
      }
      let b = [255, 255, 255, 1]
      for (const l of layers.reverse()) b = over(l, b)
      return b
    }
    const texts: unknown[] = []
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (w.nextNode()) {
      const t = w.currentNode.textContent?.trim()
      const el = w.currentNode.parentElement
      if (!t || !el || el.closest('script,style')) continue
      const r = el.getBoundingClientRect()
      if (r.width < 2 || r.height < 2) continue
      const cs = getComputedStyle(el)
      if (cs.visibility === 'hidden') continue
      const bg = bgOf(el), fg = over(parse(cs.color), bg)
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x)
      texts.push({ t: t.slice(0, 50), px: +parseFloat(cs.fontSize).toFixed(1), c: +((a + 0.05) / (b + 0.05)).toFixed(2), y: Math.round(r.top + scrollY) })
    }
    const targets = [...document.querySelectorAll('button,a,input,select,textarea')].map((e) => {
      const r = e.getBoundingClientRect()
      return { n: (e.getAttribute('aria-label') || e.textContent || (e as HTMLInputElement).placeholder || '').trim().replace(/\s+/g, ' ').slice(0, 50), tag: e.tagName, w: Math.round(r.width), h: Math.round(r.height), y: Math.round(r.top + scrollY), px: parseFloat(getComputedStyle(e).fontSize) }
    }).filter((x) => x.w > 1)
    return { height: document.documentElement.scrollHeight, vh: innerHeight, vw: innerWidth, sw: document.documentElement.scrollWidth, texts, targets }
  })
}

for (const scheme of ['light', 'dark'] as const) {
  test.describe(scheme, () => {
    test.use({ colorScheme: scheme })
    const snap = async (page: Page, name: string, full = false) => {
      await page.waitForTimeout(450)
      const dev = test.info().project.name
      await page.screenshot({ path: `${OUT}/${dev}-${scheme}-${name}${full ? '-full' : ''}.png`, fullPage: full })
      if (!full) writeFileSync(`${OUT}/${dev}-${scheme}-${name}.json`, JSON.stringify(await measure(page)))
    }
    test('walk', async ({ page }) => {
      test.setTimeout(170_000)
      await prep(page)
      await page.goto(`${MEALS_BASE}/`)
      await snap(page, '00-signin')
      await openLibrary(page)
      await snap(page, '01-recipes')
      await snap(page, '01-recipes', true)
      await page.evaluate(() => scrollTo(0, 700))
      await snap(page, '02-recipes-scrolled')
      await page.evaluate(() => scrollTo(0, 0))
      await page.getByRole('button', { name: 'Add Recipe' }).click()
      await snap(page, '03-add')
      await page.keyboard.press('Escape')
      await navigatePrimaryTab(page, 'Plan')
      await snap(page, '04-plan-empty')
      await navigatePrimaryTab(page, 'Shop')
      await snap(page, '05-shop-empty')
      await navigatePrimaryTab(page, 'Recipes')
      for (const n of ['Sunday Chicken Pot Pie', 'Honey Mustard Salmon', 'Skillet Lemon Herb Chicken Thighs', 'Smoky Black Bean Tacos'])
        await page.getByRole('button', { name: `Add ${n} to this week's plan` }).click()
      await navigatePrimaryTab(page, 'Plan')
      await page.getByLabel('Pin day for Sunday Chicken Pot Pie').selectOption('sun')
      await page.getByLabel('Pin day for Honey Mustard Salmon').selectOption('tue')
      await snap(page, '06-plan')
      await snap(page, '06-plan', true)
      await page.getByRole('button', { name: 'Add Meal' }).click()
      await snap(page, '07-add-meal')
      await page.keyboard.press('Escape')
      await navigatePrimaryTab(page, 'Shop')
      await snap(page, '08-shop')
      await snap(page, '08-shop', true)
      await page.getByRole('button', { name: 'Review Staples' }).click()
      await snap(page, '09-sweep')
      await page.keyboard.press('Escape')
      await page.evaluate(() => scrollTo(0, 620))
      await snap(page, '10-shop-scrolled')
      await page.evaluate(() => scrollTo(0, 0))
      await page.getByRole('button', { name: 'Household Settings' }).click()
      await snap(page, '11-settings')
      await page.keyboard.press('Escape')
      await navigatePrimaryTab(page, 'Recipes')
      await page.getByRole('link', { name: /Sunday Chicken Pot Pie/i }).click()
      await page.getByRole('heading', { name: 'Sunday Chicken Pot Pie', level: 1 }).waitFor()
      await page.evaluate(() => scrollTo(0, 0))
      await snap(page, '12-recipe')
      await snap(page, '12-recipe', true)
      await page.locator('#gather-section').evaluate((e) => e.scrollIntoView())
      await snap(page, '13-gather')
      await page.locator('#execute-heading').evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 70))
      await snap(page, '14-execute')
      await page.getByRole('link', { name: 'Edit', exact: true }).click()
      await page.waitForTimeout(600)
      await page.evaluate(() => scrollTo(0, 0))
      await snap(page, '15-edit')
    })
  })
}
