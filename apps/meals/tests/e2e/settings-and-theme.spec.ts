import { expect } from '@playwright/test'
import { navigatePrimaryTab, openLibrary, test } from './helpers'

test.describe('Settings, theme switching, aisle order, and dietary exclusions', () => {
  test('toggles Light / Dark / System color-scheme meta, reorders aisles live in Shop, and flags custom dietary exclusion in Library', async ({
    page,
  }) => {
    await openLibrary(page)

    // Seed Shop with Chicken Thighs (Produce, Meat & Seafood, Pantry) so aisle ordering is visible
    await page
      .getByRole('button', { name: 'Add Skillet Lemon Herb Chicken Thighs to this week' })
      .click()
    await expect(
      page.getByRole('button', {
        name: 'Take Skillet Lemon Herb Chicken Thighs off this week',
      }),
    ).toBeVisible()

    // 1. Open Settings and switch between light, dark and the phone's own setting
    await page.getByRole('button', { name: 'Settings' }).click()
    const settingsDialog = page.getByRole('dialog', { name: 'Settings' })
    await expect(settingsDialog).toBeVisible()

    const themeGroup = settingsDialog.getByRole('group', { name: 'Colors' })
    const getColorSchemeMeta = () =>
      page.locator('meta[name="color-scheme"]').getAttribute('content')

    await themeGroup.getByRole('button', { name: 'Light', exact: true }).click()
    await expect.poll(getColorSchemeMeta).toBe('light')

    await themeGroup.getByRole('button', { name: 'Dark', exact: true }).click()
    await expect.poll(getColorSchemeMeta).toBe('dark')

    await themeGroup.getByRole('button', { name: 'Same as phone' }).click()
    await expect.poll(getColorSchemeMeta).toBe('light dark')

    // 2. Add custom dietary exclusion ("cilantro")
    await settingsDialog.getByLabel('Add a food to avoid').fill('cilantro')
    await settingsDialog
      .getByRole('region', { name: 'Foods we avoid' })
      .getByRole('button', { name: 'Add', exact: true })
      .click()
    await expect(settingsDialog.getByRole('button', { name: 'Remove cilantro' })).toBeVisible()

    // Close Settings and confirm Library flags Garlicky Chicken & Cilantro Pasta
    await settingsDialog.getByRole('button', { name: 'Close' }).click()
    await expect(settingsDialog).toBeHidden()

    const pastaArticle = page
      .locator('article')
      .filter({ hasText: 'Garlicky Chicken & Cilantro Pasta' })
    const chickenArticle = page
      .locator('article')
      .filter({ hasText: 'Skillet Lemon Herb Chicken Thighs' })
    await expect(pastaArticle).toContainText('Contains cilantro')
    await expect(chickenArticle).not.toContainText('Contains cilantro')

    // 3. Navigate to Shop, verify initial aisle order (Produce before Meat & Seafood),
    //    then reorder Meat & Seafood above Produce in Settings and verify Shop updates order
    await navigatePrimaryTab(page, 'Shop')
    await expect(page.getByRole('heading', { name: 'Shop', level: 1 })).toBeVisible()

    const getAisleOrder = () => page.locator('main section > div > h2').allTextContents()
    await expect.poll(getAisleOrder).toEqual(['Produce', 'Meat & Seafood', 'Pantry'])

    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(settingsDialog).toBeVisible()

    // Default aisle order has Produce (0), Meat & Seafood (1) -> move Meat & Seafood up to position 0
    await settingsDialog.getByRole('button', { name: 'Move Meat & Seafood up' }).click()
    await settingsDialog.getByRole('button', { name: 'Close' }).click()
    await expect(settingsDialog).toBeHidden()

    await expect.poll(getAisleOrder).toEqual(['Meat & Seafood', 'Produce', 'Pantry'])
  })
})
