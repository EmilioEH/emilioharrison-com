import { expect } from '@playwright/test'
import { mockAiTest } from '../ai-test/mock-api'
import { MEALS_BASE, authenticateTestMember, test } from './helpers'

test.describe('the blind AI test', () => {
  test('nothing runs before Start, names stay hidden, and the results come at the end', async ({ page }) => {
    const { requests } = await mockAiTest(page, { failFirst: true })
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/ai-test`)

    await expect(page.getByRole('heading', { name: 'Which AI writes our recipes best?' })).toBeVisible()
    await expect(page.getByText('about 40 cents')).toBeVisible()
    expect(requests).toEqual([])

    // Swap one recipe for another from the library.
    await page.getByRole('button', { name: 'Change Corn Pies' }).click()
    await page.getByLabel('Find a recipe').fill('lemon herb')
    await page.getByRole('button', { name: /Skillet Lemon Herb Chicken Thighs/ }).click()
    await expect(page.getByText('You picked this one')).toBeVisible()

    await page.getByRole('button', { name: 'Start the test' }).click()
    await expect(page.getByText('1 of 6', { exact: true })).toBeVisible()
    expect((requests[0].picks as Array<{ id: string }>).map((pick) => pick.id)).toContain('recipe-chicken')

    const versions = page.getByRole('group', { name: 'Version' })
    const answers = page.getByRole('group', { name: 'Your pick' })
    const next = page.getByRole('button', { name: 'Next', exact: true })
    await expect(page.getByRole('heading', { name: 'Make the dough' })).toBeVisible()
    await expect(next).toBeDisabled()
    await versions.getByRole('button', { name: 'B' }).click()
    await expect(page.getByRole('heading', { name: 'First, the dough' })).toBeVisible()
    await versions.getByRole('button', { name: 'C' }).click()
    await expect(page.getByText('This AI gave no usable answer here')).toBeVisible()
    await page.getByRole('button', { name: 'I wouldn’t cook from C' }).click()

    await page.getByRole('button', { name: 'Original recipe' }).click()
    await expect(page.getByText('The recipe as it was printed.')).toBeVisible()
    await page.getByRole('button', { name: 'Close', exact: true }).click()

    await answers.getByRole('button', { name: 'B', exact: true }).click()
    await expect(page.locator('body')).not.toContainText(/gemini \d|helium/i)
    await next.click()
    await expect(page.getByText('2 of 6', { exact: true })).toBeVisible()
    expect(requests.find((r) => r.action === 'vote')).toMatchObject({ item: 'r1', vote: { best: 'b', no: ['c'] } })

    for (let i = 2; i <= 5; i++) {
      await expect(page.getByText(`${i} of 6`, { exact: true })).toBeVisible()
      await answers.getByRole('button', { name: 'No difference' }).click()
      await next.click()
    }
    await expect(page.getByText('Which list would you rather shop with?')).toBeVisible()
    await expect(page.getByText('beef chuck')).toBeVisible()
    await answers.getByRole('button', { name: 'A', exact: true }).click()
    await page.getByRole('button', { name: 'Finish and see the names' }).click()

    await expect(page.getByRole('heading', { name: 'Gemini 3.5 Flash-Lite is good enough to switch to' })).toBeVisible()
    await expect(page.getByText('Nothing has changed in the app.')).toBeVisible()
    await page.getByText('Chicken and Corn Hand Pies', { exact: true }).click()
    await expect(page.getByText('"1 cup butter" became "2 cups butter"')).toBeVisible()

    const runs = requests.filter((r) => r.action === 'run').map((r) => `${r.item}${r.slot}`)
    expect(runs).toHaveLength(24)
    expect(new Set(runs).size).toBe(24)
  })

  test('fits the screen without scrolling sideways', async ({ page }) => {
    await mockAiTest(page)
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/ai-test`)
    const isTooWide = () =>
      page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
    await expect(page.getByRole('button', { name: 'Start the test' })).toBeVisible()
    expect(await isTooWide()).toBe(false)
    await page.getByRole('button', { name: 'Start the test' }).click()
    await expect(page.getByRole('heading', { name: 'Ingredients' })).toBeVisible()
    expect(await isTooWide()).toBe(false)
  })
})
