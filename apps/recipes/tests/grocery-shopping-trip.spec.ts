import { test, expect, type Page, type Route } from '@playwright/test'

/**
 * The weekly shop: one row per item across recipes, ticks that are saved for the week (and so
 * shared with the other phone) rather than kept on this phone, and Copy producing the same list
 * that's on screen, ready to paste into a curbside order.
 */

function mondayOf(date: Date): string {
  const d = new Date(date)
  const day = d.getDay()
  d.setDate(d.getDate() - (day === 0 ? 6 : day - 1))
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const WEEK = mondayOf(new Date())

const recipe = (id: string, title: string, ingredients: unknown[]) => ({
  id,
  title,
  createdBy: 'TestUser',
  servings: 4,
  prepTime: 10,
  cookTime: 20,
  ingredients,
  steps: ['Cook.'],
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
})

const RECIPES = [
  recipe('soup', 'Chicken Soup', [
    { name: 'celery stalk', amount: '1', quantity: 1 },
    { name: 'carrot', amount: '2', quantity: 2 },
    { name: 'olive oil', amount: '1 tbsp', quantity: 1, unit: 'tbsp' },
  ]),
  recipe('bolognese', 'Weeknight Bolognese', [
    { name: 'celery stalks', amount: '3', quantity: 3 },
    { name: 'olive oil', amount: '2 tbsp', quantity: 2, unit: 'tbsp' },
    { name: 'canned tomatoes', amount: '1.5 cans', quantity: 1.5, unit: 'can' },
  ]),
]

const PLANNED = RECIPES.map((r) => ({
  id: r.id,
  weekPlan: { isPlanned: true, assignedDate: WEEK, addedBy: 'TestUser', addedByName: 'Test' },
}))

async function mockApi(page: Page, checkRequests: unknown[]) {
  await page.route('**/api/**', async (route: Route) => {
    const req = route.request()
    const url = req.url()
    const json = (body: unknown, status = 200) =>
      route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) })

    if (url.includes('/api/bootstrap'))
      return json({
        success: true,
        user: { displayName: 'Test' },
        recipes: RECIPES,
        planned: PLANNED,
        family: { family: null, members: [], currentUserId: 'TestUser', incomingInvites: [] },
      })
    if (url.includes('/api/week/planned')) return json({ success: true, planned: PLANNED })
    if (url.includes('/api/grocery/checks')) {
      checkRequests.push(req.postDataJSON())
      return json({ success: true })
    }
    // The Smart list isn't under test; Raw is what's shown when it can't be made.
    if (url.includes('/api/generate-grocery-list')) return json({ error: 'unavailable' }, 503)
    const one = url.match(/\/api\/recipes\/([^/?]+)(\?|$)/)
    if (one && req.method() === 'GET') {
      const r = RECIPES.find((x) => x.id === one[1])
      return r ? json({ success: true, recipe: r }) : json({ error: 'Not found' }, 404)
    }
    if (/\/api\/recipes(\?|$)/.test(url) && req.method() === 'GET')
      return json({ success: true, recipes: RECIPES })
    return json({ success: true })
  })
}

test('the shopping list combines rows, shares ticks for the week, and copies what is on screen', async ({
  page,
  context,
}) => {
  const checkRequests: unknown[] = []
  await context.addCookies([
    { name: 'site_auth', value: 'true', url: 'http://127.0.0.1:8788/' },
    { name: 'site_user', value: 'TestUser', url: 'http://127.0.0.1:8788/' },
    { name: 'skip_family_setup', value: 'true', url: 'http://127.0.0.1:8788/' },
  ])
  await page.addInitScript(() => {
    ;(window as unknown as { __copied: string | null }).__copied = null
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text: string) => {
          ;(window as unknown as { __copied: string }).__copied = text
        },
      },
      configurable: true,
    })
  })
  await mockApi(page, checkRequests)

  await page.goto('/protected/recipes')
  await page
    .getByRole('button', { name: /This Week/ })
    .last()
    .click()
  await page.getByRole('button', { name: 'View Grocery List' }).click()

  // One celery row for both recipes, in the plural, with the total.
  await expect(page.getByText('celery stalks', { exact: true })).toHaveCount(1)
  await expect(page.getByText('celery stalk', { exact: true })).toHaveCount(0)

  // Ticking sends the tick for this week instead of keeping it on this phone.
  await page.getByRole('button', { name: 'Tick off carrot' }).click()
  await expect(page.getByRole('button', { name: 'Untick carrot' })).toBeVisible()
  await expect.poll(() => checkRequests.length).toBe(1)
  expect(checkRequests[0]).toMatchObject({
    weekStartDate: WEEK,
    action: 'set',
    checked: true,
  })

  // Copy = the screen: aisle headers, combined and shoppable amounts, ticked items left out.
  await page.getByRole('button', { name: 'More Options' }).click()
  await page.getByRole('menuitem', { name: /Copy to Clipboard/ }).click()
  const copied = await expect
    .poll(() => page.evaluate(() => (window as unknown as { __copied: string | null }).__copied))
    .not.toBeNull()
    .then(() => page.evaluate(() => (window as unknown as { __copied: string }).__copied))

  expect(copied).toContain('- 4 celery stalks')
  expect(copied).toContain('- 3 tbsp olive oil')
  expect(copied).toContain('- 2 cans canned tomatoes')
  expect(copied).not.toContain('carrot')
})
