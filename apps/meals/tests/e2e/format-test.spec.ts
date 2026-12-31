import { expect } from '@playwright/test'
import { MEALS_BASE, authenticateTestMember, test } from './helpers'

test('the format test runs on one tap and saves one file', async ({ page }) => {
  const statuses = new Map(['tamales', 'gap', 'very-long'].map((key) => [key, 'waiting']))
  let isStarted = false
  const asked: string[] = []
  await page.route('**/api/format-test**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') {
      const body = request.postDataJSON() as { action: string; key?: string }
      asked.push(body.action)
      if (body.action === 'start') isStarted = true
      // One of them needs a second try.
      if (body.key) statuses.set(body.key, body.key === 'gap' && asked.length < 5 ? 'waiting' : 'done')
      return route.fulfill({ json: body.key ? { status: statuses.get(body.key) } : { started: true } })
    }
    if (request.url().includes('results')) return route.fulfill({ json: { about: 'test', runs: [] } })
    return route.fulfill({
      json: {
        phase: isStarted ? 'started' : 'new',
        expectedCents: 45,
        hasTamales: true,
        runs: isStarted ? [...statuses].map(([key, status]) => ({ key, status })) : [],
      },
    })
  })
  await authenticateTestMember(page.context())
  await page.goto(`${MEALS_BASE}/format-test`)

  await expect(page.getByText('about 45 cents')).toBeVisible()
  expect(asked).toEqual([])
  await page.screenshot({ path: `../../look-shots/test-start-${test.info().project.name}.png` })
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Start the test' }).click()
  await expect(page.getByText('Keep this page open.')).toBeVisible()
  expect((await download).suggestedFilename()).toBe('our-table-format-test.txt')
  await expect(page.getByText('The test is done.')).toBeVisible()

  await page.screenshot({ path: `../../look-shots/test-done-${test.info().project.name}.png` })
  const again = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save the file' }).click()
  await again
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth),
  ).toBe(false)
})
