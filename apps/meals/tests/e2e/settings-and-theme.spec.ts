import { expect, test } from '@playwright/test'
import { navigatePrimaryTab, openLibrary } from './helpers'

test.describe('Household Settings, theme switching, aisle order, and dietary exclusions', () => {
  test('toggles Light / Dark / System color-scheme meta, reorders aisles live in Shop, and flags custom dietary exclusion in Library', async ({
    page,
  }) => {
    await openLibrary(page)

    // Seed Shop with Chicken Thighs (Produce, Meat & Seafood, Pantry) so aisle ordering is visible
    await page
      .getByRole('button', { name: /Add Skillet Lemon Herb Chicken Thighs to this week's plan/i })
      .click()
    await expect(
      page.getByRole('button', {
        name: /Remove Skillet Lemon Herb Chicken Thighs from this week's plan/i,
      }),
    ).toBeVisible()

    // 1. Open Household Settings drawer and toggle Light / Dark / System
    await page.getByRole('button', { name: 'Household Settings' }).click()
    const settingsDialog = page.getByRole('dialog', { name: 'Household Settings' })
    await expect(settingsDialog).toBeVisible()

    const themeGroup = settingsDialog.getByRole('group', { name: 'Color theme preference' })
    const getColorSchemeMeta = () =>
      page.locator('meta[name="color-scheme"]').getAttribute('content')

    await themeGroup.getByRole('button', { name: 'Light', exact: true }).click()
    await expect.poll(getColorSchemeMeta).toBe('light')

    await themeGroup.getByRole('button', { name: 'Dark', exact: true }).click()
    await expect.poll(getColorSchemeMeta).toBe('dark')

    await themeGroup.getByRole('button', { name: /^System/i }).click()
    await expect.poll(getColorSchemeMeta).toBe('light dark')

    // 2. Add custom dietary exclusion ("cilantro")
    await settingsDialog.getByLabel('Add custom dietary exclusion').fill('cilantro')
    await settingsDialog
      .locator('section[aria-labelledby="settings-exclusions-heading"]')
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

    const getAisleOrder = () => page.locator('section[aria-label] > div > h2').allTextContents()
    await expect.poll(getAisleOrder).toEqual(['Produce', 'Meat & Seafood', 'Pantry'])

    await page.getByRole('button', { name: 'Household Settings' }).click()
    await expect(settingsDialog).toBeVisible()

    // Default aisle order has Produce (0), Meat & Seafood (1) -> move Meat & Seafood up to position 0
    await settingsDialog.getByRole('button', { name: 'Move Meat & Seafood up' }).click()
    await settingsDialog.getByRole('button', { name: 'Close' }).click()
    await expect(settingsDialog).toBeHidden()

    await expect.poll(getAisleOrder).toEqual(['Meat & Seafood', 'Produce', 'Pantry'])
  })
})
