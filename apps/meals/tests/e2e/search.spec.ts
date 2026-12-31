import { expect, type Page } from '@playwright/test'
import { openLibrary, test } from './helpers'

const CHICKEN = 'Skillet Lemon Herb Chicken Thighs'
const PASTA = 'Garlicky Chicken & Cilantro Pasta'
const POT_PIE = 'Sunday Chicken Pot Pie'

const box = (page: Page) => page.getByLabel('Search recipes by name or ingredient')
const recipe = (page: Page, title: string) => page.getByRole('link', { name: title })
const names = (page: Page) => page.getByRole('article').getByRole('heading')

test.describe('Search', () => {
  test('finds what she means, says why, and says when it is not exact', async ({ page }) => {
    await openLibrary(page)

    // Written as one word, and only the first letters
    await box(page).fill('potpie')
    await expect(names(page)).toHaveText([POT_PIE])
    await box(page).fill('cilan')
    await expect(names(page)).toHaveText([PASTA])

    // The name doesn't show it, so a line under it does
    await box(page).fill('peas')
    await expect(names(page)).toHaveText([POT_PIE])
    const why = page.getByRole('article').getByText('has frozen peas')
    await expect(why).toBeVisible()
    await expect(why.locator('strong')).toHaveText('peas')

    // A typo still works, and the screen says how it was read
    await box(page).fill('chiken')
    await expect(recipe(page, CHICKEN)).toBeVisible()
    await expect(page.getByText('Nothing says “chiken”, so these are for “chicken”.')).toBeVisible()

    // Nothing has both, so the closest ones show
    await box(page).fill('sausage quinoa')
    await expect(names(page)).toHaveText(['Sheet Pan Roasted Sausage & Peppers'])
    await expect(page.getByText('1 close match')).toBeVisible()
    await expect(page.getByText('Nothing here has “quinoa”. These are the closest.')).toBeVisible()
  })

  test('puts recipes with the most of a list of foods first', async ({ page }) => {
    await openLibrary(page)
    await box(page).fill('cilantro, chicken, peas')
    await expect(page.getByText('Recipes with the most of these come first.')).toBeVisible()
    await expect(names(page).last()).toHaveText(CHICKEN)
    await expect(page.getByText('has cooked chicken and frozen peas')).toBeVisible()
  })

  test('says when a filter is hiding what she searched for', async ({ page }) => {
    await openLibrary(page)
    const quick = page.getByRole('group', { name: 'Quick filters' })
    await quick.getByRole('button', { name: /^Pork/ }).click()
    await box(page).fill('cilantro')
    await expect(
      page.getByText('1 recipe matches “cilantro”, but not the filters you picked.'),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(recipe(page, PASTA)).toBeVisible()
    await expect(box(page)).toHaveValue('cilantro')
  })

  test('offers the last searches that were used, and forgets them when asked', async ({ page }) => {
    await openLibrary(page)
    const recent = page.getByRole('group', { name: 'Recent searches' })

    // Only typed: not kept
    await box(page).fill('sausage')
    await box(page).fill('')
    await expect(recent).toBeHidden()

    // Opened a recipe from it, or pressed Search: kept
    await box(page).fill('cilantro')
    await recipe(page, PASTA).click()
    await page.getByRole('link', { name: 'Back' }).click()
    await box(page).fill('pot pie')
    await box(page).press('Enter')
    await page.getByRole('button', { name: 'Clear the search' }).click()
    await expect(recent).toBeHidden()
    await box(page).click()
    await expect(recent.getByRole('listitem')).toHaveText(['pot pie', 'cilantro'])

    await recent.getByRole('button', { name: 'cilantro' }).click()
    await expect(box(page)).toHaveValue('cilantro')
    await expect(recent).toBeHidden()
    await expect(names(page)).toHaveText([PASTA])

    await page.reload()
    await page.getByRole('button', { name: 'Clear the search' }).click()
    await box(page).click()
    await expect(recent.getByRole('listitem')).toHaveText(['cilantro', 'pot pie'])
    await recent.getByRole('button', { name: 'Clear' }).click()
    await expect(recent).toBeHidden()
  })
})
