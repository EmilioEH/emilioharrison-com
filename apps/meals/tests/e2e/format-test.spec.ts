import { expect } from '@playwright/test'
import { MEALS_BASE, authenticateTestMember, test } from './helpers'

test('the format test runs on one tap and saves one file', async ({ page }) => {
  const statuses = new Map(['r1-haiku', 'r1-sonnet', 'tamales-strong'].map((key) => [key, 'waiting']))
  let isStarted = false
  const asked: string[] = []
  await page.route('**/api/format-test**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const body = request.postDataJSON() as { action: string; key?: string }
      asked.push(body.action)
      if (body.action === 'start') isStarted = true
      // One of them needs a second try.
      if (body.key) statuses.set(body.key, body.key === 'r1-sonnet' && asked.length < 5 ? 'waiting' : 'done')
      return route.fulfill({ json: body.key ? { status: statuses.get(body.key) } : { started: true } })
    }
    if (request.url().includes('results')) return route.fulfill({ json: { about: 'test', runs: [] } })
    return route.fulfill({
      json: {
        phase: isStarted ? 'started' : 'new',
        expectedCents: 60,
        isReady: true,
        runs: isStarted ? [...statuses].map(([key, status]) => ({ key, status })) : [],
      },
    })
  })
  await authenticateTestMember(page.context())
  await page.goto(`${MEALS_BASE}/format-test`)

  await expect(page.getByText('about 60 cents')).toBeVisible()
  expect(asked).toEqual([])
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Start the test' }).click()
  await expect(page.getByText('Keep this page open.')).toBeVisible()
  expect((await download).suggestedFilename()).toBe('our-table-format-test-2.txt')
  await expect(page.getByText('The test is done.')).toBeVisible()

  const again = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save the file' }).click()
  await again
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
  ).toBe(false)
})

test('the format test waits until the key is there', async ({ page }) => {
  await page.route('**/api/format-test**', (route) =>
    route.fulfill({ json: { phase: 'new', expectedCents: 60, isReady: false, runs: [] } }),
  )
  await authenticateTestMember(page.context())
  await page.goto(`${MEALS_BASE}/format-test`)
  await expect(page.getByText('The Anthropic key isn’t in place')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start the test' })).toHaveCount(0)
})
