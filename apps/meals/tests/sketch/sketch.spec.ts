import { test, expect, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
const OUT = resolve('../../sk'); mkdirSync(OUT, { recursive: true })
const URL = 'file://' + resolve('tests/sketch/sketch.html')
const audit = (page: Page, sel: string) => page.evaluate((sel) => {
  const P = (c: string) => { const m = c.match(/[\d.]+/g)!.map(Number); return [m[0], m[1], m[2], m[3] ?? 1] }
  const L = (c: number[]) => { const v = c.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4 }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
  const mix = (f: number[], b: number[], a: number) => [0, 1, 2].map((i) => f[i] * a + b[i] * (1 - a)).concat(1)
  const out: string[] = []
  document.querySelectorAll(sel).forEach((sk) => {
    const box = sk.getBoundingClientRect(), z = box.width / 390, w = document.createTreeWalker(sk, NodeFilter.SHOW_TEXT), id = sk.id || sel
    while (w.nextNode()) {
      const t = w.currentNode.textContent!.trim(), e = w.currentNode.parentElement!; if (!t || e.closest('style')) continue
      const g = document.createRange(); g.selectNode(w.currentNode); const r = g.getBoundingClientRect(), cs = getComputedStyle(e)
      if (!e.closest('.chs') && (r.right > box.right - 6 * z || r.left < box.left + 6 * z)) out.push(`${id} EDGE ${t.slice(0, 40)}`)
      if (parseFloat(cs.fontSize) < 15) out.push(`${id} SMALL ${cs.fontSize} ${t}`)
      let bg = [255, 255, 255, 1], op = 1; const chain: number[][] = []
      for (let n: Element | null = e; n; n = n.parentElement) { op *= +getComputedStyle(n).opacity; const c = P(getComputedStyle(n).backgroundColor); if (c[3]) chain.push(c); if (c[3] === 1) break }
      for (const c of chain.reverse()) bg = mix(c, bg, c[3])
      const f = mix(P(cs.color), bg, op), [a, b] = [L(f), L(bg)].sort((x, y) => y - x), k = (a + 0.05) / (b + 0.05)
      if (k < 4.5) out.push(`${id} CONTRAST ${k.toFixed(2)} ${t.slice(0, 30)}`)
    }
    sk.querySelectorAll('.main,.sec,.c,.dy,.t,.o,.pl,button').forEach((e) => { const r = e.getBoundingClientRect(); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) out.push(`${id} CLIPPED ${e.textContent!.slice(0, 40)}`); if (r.height < 43.5 * z) out.push(`${id} SHORT ${Math.round(r.height / z)} ${e.textContent!.slice(0, 30)}`) })
  })
  return [...new Set(out)]
}, sel)
test('frames', async ({ page }) => {
  await page.goto(URL); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500)
  for (const id of await page.$$eval('.sk[id]', (e) => e.map((x) => x.id))) await page.locator('#' + id).screenshot({ path: `${OUT}/${id}.png` })
  writeFileSync(`${OUT}/audit.txt`, (await audit(page, '.sk[id]')).join('\n'))
})
test('tap through', async ({ page }) => {
  const errs: string[] = []; page.on('pageerror', (e) => errs.push(String(e)))
  await page.goto(URL); await page.evaluate(() => document.fonts.ready)
  const p = page.locator('#proto'), notes: string[] = []; let n = 0
  const snap = async () => { notes.push(...(await audit(page, '#proto .sk'))); await p.screenshot({ path: `${OUT}/tap-${++n}.png` }) }
  const tap = (name: string | RegExp) => p.getByRole('button', { name, exact: typeof name === 'string' }).first().click()
  await snap()
  await tap(/^20 min or less/); await tap(/^Chicken/); await tap(/^Fish/); await expect(p.getByText('5 recipes')).toBeVisible()
  await tap(/^Add to next week: Honey/); await tap(/^Add to next week: Skillet/); await expect(p.getByText('Next week: 2 dinners')).toBeVisible(); await snap()
  await tap(/^Skillet Lemon Herb/); await p.locator('.ig').nth(1).click(); await expect(p.getByText('1 of 6 ready')).toBeVisible(); await snap()
  await p.locator('.sp').first().click(); await p.locator('.sp').nth(1).scrollIntoViewIfNeeded(); await snap()
  await tap('Back'); await expect(p.getByText('5 recipes')).toBeVisible(); await expect(p.getByRole('button', { name: /^Chicken/ }).first()).toHaveAttribute('aria-pressed', 'true')
  await tap('See week'); await tap(/^Day for Skillet/); await tap('Thu'); await snap(); await tap('Done'); await expect(p.getByText('2 dinners')).toBeVisible(); await snap()
  await tap('Choose more dinners'); await expect(p.getByText('5 recipes')).toBeVisible(); await tap('All filters'); await tap(/^Kid-friendly/); await snap(); await tap(/^Show \d/)
  await tap(/^Add to next week: Sheet/); await expect(p.getByText('Next week: 3 dinners')).toBeVisible()
  await tap('Shop'); await expect(p.getByText('Produce')).toBeVisible(); await p.locator('.ck').first().click(); await snap()
  await tap('Recipes'); await p.getByRole('button', { name: 'Clear', exact: true }).click(); await tap(/^Fish/); await tap(/^Kid-friendly/); await expect(p.getByText('No recipes match')).toBeVisible(); await snap()
  await tap('Clear filters'); await expect(p.getByText('8 recipes')).toBeVisible()
  writeFileSync(`${OUT}/tap.txt`, [...errs, ...new Set(notes)].join('\n')); expect(errs).toEqual([])
})

test('page layout', async ({ page }) => {
  const errs: string[] = [], out: string[] = []; page.on('pageerror', (e) => errs.push(String(e)))
  for (const w of [360, 390, 820, 1200]) for (const scheme of ['light', 'dark'] as const) {
    if (scheme === 'dark' && w !== 390) continue
    await page.setViewportSize({ width: w, height: 844 }); await page.emulateMedia({ colorScheme: scheme })
    await page.goto('file://' + resolve('tests/sketch/page.html')); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400)
    out.push(w + ' ' + JSON.stringify(await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth, document.documentElement.scrollHeight])))
    await page.evaluate(() => document.querySelectorAll('img').forEach((i) => i.loading = 'eager')); await page.waitForTimeout(400)
    await page.screenshot({ path: `${OUT}/page-${w}-${scheme}.jpg`, type: 'jpeg', quality: 60, fullPage: true, scale: 'css' })
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('[data-z]').nth(1).click(); await expect(page.locator('#zoom')).toBeVisible(); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/zoom.jpg`, type: 'jpeg', scale: 'css' })
  await page.locator('#zoom img').click(); await expect(page.locator('#zoom')).toBeHidden()
  writeFileSync(`${OUT}/page.txt`, [...errs, ...out].join('\n')); expect(errs).toEqual([])
})
