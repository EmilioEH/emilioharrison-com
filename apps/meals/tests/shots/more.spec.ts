import { test, type Page } from '@playwright/test'
import { mkdirSync, writeFileSync } from 'node:fs'
import { authenticateTestMember, MEALS_BASE, navigatePrimaryTab, openLibrary } from '../e2e/helpers'

const OUT = '../../more'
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


const snap = async (page: Page, n: string) => { await page.waitForTimeout(900); await page.screenshot({ path: `${OUT}/${n}.png` }) }
test('more', async ({ page }) => {
  test.setTimeout(120_000)
  await prep(page)
  await openLibrary(page)
  await page.getByRole('button', { name: 'Add Recipe' }).click()
  await snap(page, 'add-url')
  await page.getByRole('tab', { name: 'Manual' }).click()
  await snap(page, 'add-manual')
  await page.keyboard.press('Escape'); await page.waitForTimeout(400)
  const main = page.locator('main')
  await main.getByRole('button', { name: 'Turkey', exact: true }).click()
  await main.getByRole('button', { name: '≤ 20m' }).click()
  await page.getByText('No matching recipes').evaluate((e) => e.scrollIntoView({ block: 'center' }))
  await snap(page, 'no-match')
  await page.getByRole('button', { name: 'Clear filters' }).last().click()
  for (const n of ['Sunday Chicken Pot Pie', 'Honey Mustard Salmon', 'Skillet Lemon Herb Chicken Thighs', 'Smoky Black Bean Tacos'])
    await page.getByRole('button', { name: `Add ${n} to this week's plan` }).click()
  await navigatePrimaryTab(page, 'Shop')
  await page.getByRole('button', { name: 'Review Staples' }).click()
  await page.getByRole('button', { name: /Have all/ }).click()
  await snap(page, 'sweep-done')
  await page.keyboard.press('Escape'); await page.waitForTimeout(400)
  await navigatePrimaryTab(page, 'Recipes')
  await page.getByRole('link', { name: /Sunday Chicken Pot Pie/i }).click()
  await page.getByRole('heading', { name: 'Sunday Chicken Pot Pie', level: 1 }).waitFor()
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  const steps = page.getByRole('heading', { name: 'Steps', exact: true }); await steps.waitFor()
  await steps.evaluate((e) => scrollTo(0, e.getBoundingClientRect().top + scrollY - 80))
  await snap(page, 'edit-steps')
})
