import { test } from '@playwright/test'
import { MEALS_BASE, authenticateTestMember } from '../e2e/helpers'

for (const [size, width, height, scheme] of [['phone', 412, 900, 'light'], ['small', 360, 780, 'light'], ['dark', 412, 900, 'dark'], ['fold', 860, 1000, 'light']] as const) {
  test(size, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await page.emulateMedia({ colorScheme: scheme })
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/recipes/recipe-beef`)
    await page.waitForTimeout(1200)
    await page.screenshot({ path: `../../look-shots/${size}-top.png` })
    await page.screenshot({ path: `../../look-shots/${size}-full.png`, fullPage: true })
    if (size !== 'phone') return
    await page.goto(`${MEALS_BASE}/recipes/recipe-potpie`)
    await page.waitForTimeout(800)
    await page.screenshot({ path: `../../look-shots/old-full.png`, fullPage: true })
    await page.goto(`${MEALS_BASE}/recipes/recipe-beef/edit`)
    await page.getByRole('button', { name: /^Instructions/ }).click()
    await page.waitForTimeout(500)
    await page.screenshot({ path: `../../look-shots/edit-full.png`, fullPage: true })
  })
}
