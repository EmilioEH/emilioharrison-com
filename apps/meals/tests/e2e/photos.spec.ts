import { expect } from '@playwright/test'
import { MEALS_BASE, navigatePrimaryTab, openLibrary, test } from './helpers'

const CHICKEN = 'Skillet Lemon Herb Chicken Thighs'

test.describe('photos that cannot be loaded', () => {
  test('every screen looks like the recipe has no photo', async ({ page }) => {
    await page.route('**/api/uploads/**', (route) => route.fulfill({ status: 500, body: 'no' }))
    await openLibrary(page)
    await expect(page.getByRole('main').locator('img')).toHaveCount(0)

    await page.getByRole('button', { name: `Add ${CHICKEN} to this week` }).click()
    await navigatePrimaryTab(page, 'Plan')
    const dinner = page.getByRole('main').getByRole('link', { name: new RegExp(CHICKEN) })
    await expect(dinner).toBeVisible()
    await expect(page.getByRole('main').locator('img')).toHaveCount(0)

    await dinner.click()
    await expect(page.getByRole('heading', { name: CHICKEN, level: 1 })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Open the .*photo/ })).toHaveCount(0)
    await expect(page.getByRole('main').locator('img')).toHaveCount(0)

    // The photo is still saved, so Edit says so instead of offering to add one.
    await page.getByRole('link', { name: 'Edit', exact: true }).click()
    await expect(page.getByText("it can't be shown right now")).toBeVisible()
    await expect(page.getByText('Change photo')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Remove photo' })).toBeVisible()
    await expect(page.getByRole('main').locator('img')).toHaveCount(0)
  })

  test('a recipe with one bad photo shows the ones that work', async ({ page }) => {
    await page.route('**/api/uploads/fixture-chicken-1.png', (route) =>
      route.fulfill({ status: 404, body: 'no' }),
    )
    await openLibrary(page)
    await page.goto(`${MEALS_BASE}/recipes/recipe-chicken`)
    const open = page.getByRole('button', {
      name: `Open the photo of ${CHICKEN}`,
    })
    await expect(open).toBeVisible()
    await expect(open.locator('img')).toHaveAttribute('src', /fixture-chicken-2/)
  })
})
