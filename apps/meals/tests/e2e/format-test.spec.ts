import { expect } from '@playwright/test'
import { MEALS_BASE, authenticateTestMember, test } from './helpers'

test('the format test runs on one tap and saves one file', async ({ page }) => {
  const statuses = new Map(['r1-lite', 'r1-strong', 'made-up-lite'].map((key) => [key, 'waiting']))
  let isStarted = false
  const asked: string[] = []
  await page.route('**/api/format-test**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const body = request.postDataJSON() as { action: string; key?: string }
      asked.push(body.action)
      if (body.action === 'start') isStarted = true
      // One of them needs a second try.
      if (body.key) statuses.set(body.key, body.key === 'r1-strong' && asked.length < 5 ? 'waiting' : 'done')
      return route.fulfill({ json: body.key ? { status: statuses.get(body.key) } : { started: true } })
    }
    if (request.url().includes('results')) return route.fulfill({ json: { about: 'test', runs: [] } })
    return route.fulfill({
      json: {
        phase: isStarted ? 'started' : 'new',
        expectedCents: 50,
        runs: isStarted ? [...statuses].map(([key, status]) => ({ key, status })) : [],
      },
    })
  })
  await authenticateTestMember(page.context())
  await page.goto(`${MEALS_BASE}/format-test`)

  await expect(page.getByText('about 50 cents')).toBeVisible()
  expect(asked).toEqual([])
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Start the test' }).click()
  await expect(page.getByText('Keep this page open.')).toBeVisible()
  expect((await download).suggestedFilename()).toBe('our-table-format-test.txt')
  await expect(page.getByText('The test is done.')).toBeVisible()

  const again = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save the file' }).click()
  await again
  const { scrollWidth, clientWidth } = await page.evaluate(() => document.documentElement)
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
})
