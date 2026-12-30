import { expect, type Page } from '@playwright/test'
import { navigatePrimaryTab, openLibrary, test } from './helpers'

const CHICKEN = 'Skillet Lemon Herb Chicken Thighs'
const PASTA = 'Garlicky Chicken & Cilantro Pasta'

/** The + beside a recipe turns into a check. Its name says what a tap does. */
async function addToWeek(page: Page, title: string) {
  await page.getByRole('button', { name: `Add ${title} to this week` }).click()
  await expect(page.getByRole('button', { name: `Take ${title} off this week` })).toBeVisible()
}

test.describe('Plan and Shop core loop', () => {
  test('two dinners: a day, more people, one merged list, the pantry check, the cart, and a cooked dinner taken back off', async ({
    page,
  }) => {
    await openLibrary(page)

    // 1. Pick two dinners. The strip at the bottom always says which week they go to
    await addToWeek(page, CHICKEN)
    await addToWeek(page, PASTA)
    const strip = page.getByRole('button', { name: /Change the week/ })
    await expect(strip).toContainText('This week: 2 dinners')
    await expect(strip).toContainText('Chicken Thighs')

    // 2. Plan: put the chicken on Tuesday, and cook the pasta for 8 instead of 4
    await page.getByRole('link', { name: 'See week' }).click()
    await expect(page.getByRole('heading', { name: 'Plan', level: 1 })).toBeVisible()
    await expect(page.getByText('2 dinners')).toBeVisible()

    await page.getByRole('button', { name: new RegExp(`^${CHICKEN}: any day`) }).click()
    const chickenSheet = page.getByRole('dialog', { name: CHICKEN })
    await chickenSheet.getByRole('button', { name: 'Tuesday' }).click()
    await expect(chickenSheet.getByRole('button', { name: 'Tuesday' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await chickenSheet.getByRole('button', { name: 'Done' }).click()
    await expect(chickenSheet).toBeHidden()
    await expect(page.getByRole('button', { name: new RegExp(`^${CHICKEN}: Tuesday`) })).toHaveText(
      'Tue',
    )

    await page.getByRole('button', { name: new RegExp(`^${PASTA}: any day`) }).click()
    const pastaSheet = page.getByRole('dialog', { name: PASTA })
    for (let i = 0; i < 4; i++) {
      await pastaSheet.getByRole('button', { name: 'Cook for one more' }).click()
    }
    await expect(pastaSheet.getByRole('region', { name: 'How many people?' })).toContainText('8')
    // Leaving the sheet straight away must not lose the last taps
    await pastaSheet.getByRole('button', { name: 'Done' }).click()
    await expect(pastaSheet).toBeHidden()

    // 3. Shop opens on the list, in store order, with shared food added up
    await navigatePrimaryTab(page, 'Shop')
    await expect(page.getByRole('heading', { name: 'Shop', level: 1 })).toBeVisible()
    const produce = page.getByRole('region', { name: 'Produce' })
    const meat = page.getByRole('region', { name: 'Meat & Seafood' })
    const pantry = page.getByRole('region', { name: 'Pantry', exact: true })
    await expect(produce).toBeVisible()
    const aisles = await page.locator('main section > div > h2').allTextContents()
    expect(aisles).toEqual(['Produce', 'Meat & Seafood', 'Pantry'])

    // 1 lb for the chicken + 2 lbs for twice the pasta
    const chicken = meat.getByRole('button', { name: /boneless chicken thighs/i })
    await expect(chicken).toContainText('3 lbs')
    await expect(chicken).toContainText('Chicken Thighs, Garlicky Chicken')
    const onion = produce.getByRole('button', { name: /yellow onion/i })
    await expect(onion).toContainText('2')
    // 2 tbsp + ½ cup
    await expect(pantry.getByRole('button', { name: /olive oil/i })).toContainText(/⅝ cup|10 tbsp/)
    await expect(produce.getByRole('button', { name: /fresh cilantro/i })).toContainText('2 bunches')
    await expect(pantry.getByRole('button', { name: /dried pasta/i })).toContainText('1 lb')

    // 4. Pantry check: she has the olive oil
    await page.getByRole('button', { name: /Check the pantry first/ }).click()
    const check = page.getByRole('dialog', { name: 'Check the pantry' })
    await check
      .getByRole('group', { name: /olive oil/i })
      .getByRole('button', { name: 'Have it' })
      .click()
    await expect(check.getByRole('status')).toContainText(/^\s*1 of/)
    await check.getByRole('button', { name: 'Done' }).click()
    await expect(check.getByRole('heading', { name: 'Pantry checked' })).toBeVisible()
    await check.getByRole('button', { name: 'Back to the list' }).click()
    await expect(check).toBeHidden()
    await expect(pantry.getByRole('button', { name: /olive oil/i })).toHaveCount(0)
    const have = page.getByRole('region', { name: 'Already in the pantry' })
    await have.getByRole('button', { name: /Already in the pantry/ }).click()
    await expect(have).toContainText(/olive oil/i)

    // 5. Into the cart: crossed off where it stands, so nothing jumps under her thumb
    await chicken.click()
    await expect(chicken).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('1 in the cart')).toBeVisible()
    await expect(meat).toContainText(/boneless chicken thighs/i)

    // 6. Something that isn't in a recipe
    await page.getByRole('button', { name: 'Add an item' }).click()
    const add = page.getByRole('dialog', { name: 'Add an item' })
    await add.getByLabel('What do you need?').fill('paper towels')
    await add.getByRole('button', { name: 'Add to the list' }).click()
    await expect(add.getByRole('status')).toContainText('Added paper towels')
    await add.getByRole('button', { name: 'Done' }).click()
    await expect(page.getByRole('button', { name: /^paper towels/i })).toBeVisible()

    // 7. The pasta is cooked, so its food comes off the list and hers stays
    await navigatePrimaryTab(page, 'Plan')
    await page.getByRole('button', { name: new RegExp(`^${PASTA}: any day`) }).click()
    await pastaSheet.getByRole('button', { name: 'Mark as cooked' }).click()
    await expect(pastaSheet).toBeHidden()
    await expect(page.getByRole('list', { name: 'Cooked' })).toContainText(PASTA)

    await navigatePrimaryTab(page, 'Shop')
    await expect(page.getByRole('button', { name: /^paper towels/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /fresh cilantro/i })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /dried pasta/i })).toHaveCount(0)
    await expect(onion).toContainText('1')
    await expect(onion).not.toContainText('Garlicky Chicken')
    await expect(chicken).toHaveAttribute('aria-pressed', 'true')
    await expect(chicken).toContainText('1 lb')
    await expect(have).toContainText('1')
  })

  test('another week is picked in one place, and every screen follows', async ({ page }) => {
    await openLibrary(page)
    await page.getByRole('button', { name: /Change the week/ }).click()
    const weeks = page.getByRole('dialog', { name: 'Which week?' })
    await weeks.getByRole('button', { name: /^Next week/ }).click()
    await expect(weeks).toBeHidden()
    await page.getByRole('button', { name: `Add ${CHICKEN} to next week` }).click()
    await expect(page.getByRole('button', { name: `Take ${CHICKEN} off next week` })).toBeVisible()

    await navigatePrimaryTab(page, 'Plan')
    const week = page.getByRole('group', { name: 'Week' })
    await expect(week.getByRole('button', { name: 'Next week' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.getByRole('list', { name: 'Dinners' })).toContainText(CHICKEN)

    await navigatePrimaryTab(page, 'Shop')
    await expect(page.getByRole('button', { name: /^Next week/ })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Meat & Seafood' })).toBeVisible()

    // This week is still empty
    await navigatePrimaryTab(page, 'Plan')
    await week.getByRole('button', { name: 'This week' }).click()
    await expect(page.getByRole('heading', { name: 'No dinners yet' })).toBeVisible()
  })
})
