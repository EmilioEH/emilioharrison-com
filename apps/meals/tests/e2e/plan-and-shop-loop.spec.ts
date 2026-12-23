import { expect, test } from '@playwright/test'
import { navigatePrimaryTab, openLibrary } from './helpers'

test.describe('Plan and Shop core loop', () => {
  test('plans two meals (pin Tue, scale 2x), merges groceries across weight/volume/each, sweeps pantry, checks off, adds manual staple, and subtracts cooked meal cleanly', async ({
    page,
  }) => {
    await openLibrary(page)

    // 1. Add two meals from Library to this week's Plan
    await page
      .getByRole('button', { name: /Add Skillet Lemon Herb Chicken Thighs to this week's plan/i })
      .click()
    await expect(
      page.getByRole('button', {
        name: /Remove Skillet Lemon Herb Chicken Thighs from this week's plan/i,
      }),
    ).toBeVisible()

    await page
      .getByRole('button', { name: /Add Garlicky Chicken & Cilantro Pasta to this week's plan/i })
      .click()
    await expect(
      page.getByRole('button', {
        name: /Remove Garlicky Chicken & Cilantro Pasta from this week's plan/i,
      }),
    ).toBeVisible()

    // 2. Switch to Plan, pin Chicken Thighs to Tue, scale Cilantro Pasta to 2x
    await navigatePrimaryTab(page, 'Plan')
    await expect(page.getByRole('heading', { name: 'Plan', level: 1 })).toBeVisible()

    const chickenDaySelect = page.getByLabel('Pin day for Skillet Lemon Herb Chicken Thighs')
    await chickenDaySelect.selectOption('tue')
    const chickenPlanCard = page
      .locator('li')
      .filter({ hasText: 'Skillet Lemon Herb Chicken Thighs' })
    await expect(chickenPlanCard.getByText('Tue', { exact: true })).toBeVisible()

    const pastaScaleGroup = page.getByRole('group', {
      name: 'Servings scale for Garlicky Chicken & Cilantro Pasta',
    })
    const pasta2xButton = pastaScaleGroup.getByRole('button', { name: '2×' })
    await pasta2xButton.click()
    await expect(pasta2xButton).toHaveAttribute('aria-pressed', 'true')

    // 3. Switch to Shop and verify unit-normalized merges across weight, volume, and each + attribution + aisles
    await navigatePrimaryTab(page, 'Shop')
    await expect(page.getByRole('heading', { name: 'Shop', level: 1 })).toBeVisible()

    const produceSection = page.locator('section[aria-label="Produce"]')
    const meatSection = page.locator('section[aria-label="Meat & Seafood"]')
    const pantrySection = page.locator('section[aria-label="Pantry"]')

    await expect(produceSection).toBeVisible()
    await expect(meatSection).toBeVisible()
    await expect(pantrySection).toBeVisible()

    // Verify aisle ordering matches default store walk order (Produce -> Meat & Seafood -> Pantry)
    const aisleHeadings = await page
      .locator('section[aria-label] > div > h2')
      .allTextContents()
    expect(aisleHeadings.indexOf('Produce')).toBeLessThan(aisleHeadings.indexOf('Meat & Seafood'))
    expect(aisleHeadings.indexOf('Meat & Seafood')).toBeLessThan(aisleHeadings.indexOf('Pantry'))

    // Weight merge: 1 lb (Chicken Thighs 1x) + 2 lbs (Pasta 2x) = 3 lbs boneless chicken thighs
    const chickenRow = meatSection.getByRole('button', { name: /boneless chicken thighs/i })
    await expect(chickenRow).toContainText('3 lbs')
    await expect(chickenRow).toContainText('Skillet Lemon Herb Chicken Thighs')
    await expect(chickenRow).toContainText('Garlicky Chicken & Cilantro Pasta')

    // Count ("each") merge: 1 (Chicken Thighs 1x) + 1 (Pasta 2x of 1/2) = 2 yellow onions
    const onionRow = produceSection.getByRole('button', { name: /yellow onion/i })
    await expect(onionRow).toContainText('2')
    await expect(onionRow).toContainText('yellow onions')
    await expect(onionRow).toContainText('Skillet Lemon Herb Chicken Thighs')
    await expect(onionRow).toContainText('Garlicky Chicken & Cilantro Pasta')

    // Volume merge: 2 tbsp (Chicken Thighs 1x) + 1/2 cup (Pasta 2x of 1/4 cup) = ⅝ cup (or 10 tbsp) olive oil
    const oilRow = pantrySection.getByRole('button', { name: /olive oil/i })
    await expect(oilRow).toContainText(/⅝ cup|10 tbsp/)
    await expect(oilRow).toContainText('Skillet Lemon Herb Chicken Thighs')
    await expect(oilRow).toContainText('Garlicky Chicken & Cilantro Pasta')

    // Un-shared items from Pasta 2x are present before cooking
    await expect(produceSection.getByRole('button', { name: /fresh cilantro/i })).toContainText(
      '2 bunches',
    )
    await expect(pantrySection.getByRole('button', { name: /dried pasta/i })).toContainText('1 lb')

    // 4. Run 30-second Pantry Sweep to skip a staple (olive oil) into "In pantry"
    await page.getByRole('button', { name: 'Review Staples' }).click()
    const sweepDialog = page.getByRole('dialog', { name: 'Quick Pantry Sweep' })
    await expect(sweepDialog).toBeVisible()

    const oliveOilSweepCard = sweepDialog.locator('li').filter({ hasText: 'olive oil' })
    await oliveOilSweepCard.getByRole('button', { name: 'Already have' }).click()
    await sweepDialog.getByRole('button', { name: 'Done' }).click()
    await expect(sweepDialog).toBeHidden()

    await expect(pantrySection.getByRole('button', { name: /olive oil/i })).toBeHidden()
    const inPantrySection = page.locator('section[aria-label="Items already in pantry"]')
    await expect(inPantrySection).toContainText('In pantry (1)')
    await inPantrySection.getByRole('button', { name: /In pantry \(1\)/i }).click()
    await expect(inPantrySection).toContainText('olive oil')

    // 5. Check off an item (boneless chicken thighs) into "In cart"
    await chickenRow.click()
    const inCartSection = page.locator('section[aria-label="Items in cart"]')
    await expect(inCartSection).toContainText('In cart (1)')
    await inCartSection.getByRole('button', { name: /In cart \(1\)/i }).click()
    await expect(inCartSection).toContainText('boneless chicken thighs')

    // 6. Quick-add a manual staple ("paper towels")
    await page.getByLabel('Add extra item').fill('paper towels')
    await page.getByRole('button', { name: '+ Add' }).click()
    await expect(page.getByRole('button', { name: /^paper towels\b/i })).toBeVisible()

    // 7. Return to Plan and mark Garlicky Chicken & Cilantro Pasta as Cooked
    await navigatePrimaryTab(page, 'Plan')
    const pastaPlanCard = page
      .locator('li')
      .filter({ hasText: 'Garlicky Chicken & Cilantro Pasta' })
    await pastaPlanCard.getByRole('button', { name: 'Mark Cooked' }).click()
    await expect(page.getByRole('heading', { name: 'Cooked this week' })).toBeVisible()

    // 8. Return to Shop: confirm un-shared Pasta ingredients are subtracted,
    //    while manual staple ("paper towels"), remaining check-off, and pantry skip stay intact
    await navigatePrimaryTab(page, 'Shop')
    await expect(page.getByRole('heading', { name: 'Shop', level: 1 })).toBeVisible()

    // Un-shared Pasta ingredients are gone
    await expect(page.getByRole('button', { name: /fresh cilantro/i })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /dried pasta/i })).toHaveCount(0)

    // Shared yellow onion cleanly drops back to 1 yellow onion (Chicken Thighs only)
    const remainingOnionRow = page
      .locator('section[aria-label="Produce"]')
      .getByRole('button', { name: /yellow onion/i })
    await expect(remainingOnionRow).toContainText('1')
    await expect(remainingOnionRow).toContainText('Skillet Lemon Herb Chicken Thighs')
    await expect(remainingOnionRow).not.toContainText('Garlicky Chicken & Cilantro Pasta')

    // Manual staple remains intact
    await expect(page.getByRole('button', { name: /^paper towels\b/i })).toBeVisible()

    // Remaining check-off (boneless chicken thighs) stays checked in "In cart (1)" with reduced qty 1 lb
    const inCartAfter = page.locator('section[aria-label="Items in cart"]')
    await expect(inCartAfter).toContainText('In cart (1)')
    await inCartAfter.getByRole('button', { name: /In cart \(1\)/i }).click()
    await expect(inCartAfter).toContainText('1 lb')
    await expect(inCartAfter).toContainText('boneless chicken thighs')

    // Pantry-skipped olive oil remains tucked in "In pantry (1)"
    const inPantryAfter = page.locator('section[aria-label="Items already in pantry"]')
    await expect(inPantryAfter).toContainText('In pantry (1)')
  })
})
