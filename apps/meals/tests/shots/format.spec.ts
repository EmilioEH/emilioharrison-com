import { test } from '@playwright/test'
import { MEALS_BASE, authenticateTestMember } from '../e2e/helpers'

test('shots', async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 860 })
  let phase = 'new'
  let isReady = false
  let runs: Array<{ key: string; status: string }> = []
  await page.route('**/api/format-test**', (route) => {
    if (route.request().method() === 'POST') return new Promise(() => {})
    return route.fulfill({ json: { phase, expectedCents: 60, isReady, runs } })
  })
  await authenticateTestMember(page.context())
  const shot = async (name: string) => {
    await page.waitForTimeout(800)
    await page.screenshot({ path: `../../look-shots/${name}.png` })
  }
  await page.goto(`${MEALS_BASE}/format-test`)
  await shot('0-no-key')
  isReady = true
  await page.reload()
  await shot('1-start')
  phase = 'started'
  runs = Array.from({ length: 16 }, (_, i) => ({ key: `r${i}`, status: i < 5 ? 'done' : 'waiting' }))
  await page.reload()
  await page.getByRole('button', { name: 'Go on with the test' }).click()
  await shot('2-going')
  runs = runs.map((run) => ({ ...run, status: 'done' }))
  await page.reload()
  await shot('3-done')
})
