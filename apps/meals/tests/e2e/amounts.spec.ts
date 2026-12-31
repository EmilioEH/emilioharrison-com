import { expect } from '@playwright/test'
import { mockAmounts } from '../amounts/mock-api'
import { MEALS_BASE, authenticateTestMember, test } from './helpers'

test.describe('checking amounts that lost a number', () => {
  test('changes nothing before the last button, then only what was picked, and can undo it', async ({ page }) => {
    const { requests } = await mockAmounts(page)
    const fixes = () => requests.filter((request) => request.action === 'fix')
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/amounts`)

    await expect(page.getByRole('heading', { name: 'Did these lose a number?' })).toBeVisible()
    await expect(page.getByText('All 473 recipes were checked.')).toBeVisible()
    // The web page settled the soup, so it moved up from "Can't tell".
    await expect(page.getByRole('heading', { name: 'These lost a number (3)' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'These probably did (2)' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Can’t tell (1)' })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Probably right (1)' })).toBeVisible()
    await page.getByRole('heading', { name: 'Look at these yourself (1)' }).click()
    await expect(page.getByText('1⁄2 cups oat milk')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nothing to put right yet' })).toBeDisabled()

    await page.getByRole('button', { name: 'Choose “Put right” for all 3' }).click()
    await page.getByRole('group', { name: 'smoked paprika, Smoky Sprout Tacos' }).getByRole('button', { name: 'Leave it' }).click()
    await page.getByRole('group', { name: /heavy cream/ }).getByRole('button', { name: 'Not sure' }).click()
    await expect(page.getByText('1 of these still need your answer')).toBeVisible()

    await page.getByRole('button', { name: 'See the 2 changes' }).click()
    const review = page.getByRole('dialog', { name: 'Your changes' })
    await expect(review.getByText('This changes 2 amounts in 2 recipes')).toBeVisible()
    await expect(review.getByText('smoked paprika')).toBeHidden()
    expect(fixes()).toEqual([])

    await review.getByRole('button', { name: 'Change 2 amounts' }).click()
    await expect(page.getByText('2 amounts are right again')).toBeVisible()
    expect(fixes().map(({ id, keys }) => [id, keys])).toEqual([
      ['m1', ['m1_Brusselssprouts']],
      ['m4', ['m4_koshersalt']],
    ])

    await page.getByRole('heading', { name: 'Put right already (2)' }).click()
    await page.getByRole('button', { name: 'Undo Lemon Chicken Soup' }).click()
    await expect(page.getByRole('heading', { name: 'Put right already (1)' })).toBeVisible()
    // Undone means undone: it isn't still picked for the next time.
    await expect(page.getByRole('group', { name: /kosher salt/ })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Nothing to put right yet' })).toBeDisabled()
  })

  test('says so when a recipe was changed in between, or could not be checked', async ({ page }) => {
    await mockAmounts(page, { changed: 'm1', failFirst: true })
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/amounts`)
    await expect(page.getByText('20 recipes could not be checked')).toBeVisible({ timeout: 15_000 })
    await page.getByRole('button', { name: 'Check the rest' }).click()
    await expect(page.getByText('All 473 recipes were checked.')).toBeVisible()

    await page.getByRole('group', { name: /Brussels sprouts/ }).getByRole('button', { name: 'Put right' }).click()
    await page.getByRole('button', { name: 'See the change' }).click()
    await page.getByRole('button', { name: 'Change 1 amount' }).click()
    await expect(page.getByText('Smoky Sprout Tacos was changed since the check')).toBeVisible()
    await expect(page.getByRole('group', { name: /Brussels sprouts/ })).toBeVisible()
  })

  test('fits the screen without scrolling sideways', async ({ page }) => {
    await mockAmounts(page)
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/amounts`)
    await expect(page.getByRole('heading', { name: 'Did these lose a number?' })).toBeVisible()
    const isTooWide = () =>
      page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    expect(await isTooWide()).toBe(false)
  })
})
