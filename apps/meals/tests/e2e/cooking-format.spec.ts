import { expect } from '@playwright/test'
import { openLibrary, test } from './helpers'

test('a recipe in the cooking format: at a glance, for more people, crossed off and edited', async ({ page }) => {
  await openLibrary(page)
  await page.getByRole('link', { name: /Sunday Beef with Quick Onions/i }).click()
  await expect(page.getByRole('heading', { name: 'Sunday Beef with Quick Onions', level: 1 })).toBeVisible()

  const facts = page.getByRole('region', { name: 'Time and servings' })
  await expect(facts).toContainText('Total, about')
  await expect(facts).toContainText('3 h 15')
  await expect(facts).not.toContainText('Hands-on')
  await expect(page.getByText('The recipe doesn’t say what size pot to use.')).toBeVisible()

  // Volume, weight and how it is cut, by part of the dish
  const ingredients = page.getByRole('region', { name: 'Ingredients' })
  await expect(ingredients.getByRole('heading', { name: 'Quick onions' })).toBeVisible()
  const beef = ingredients.getByRole('button', { name: /beef chuck/ })
  await expect(beef).toContainText('3 lb')
  await expect(beef).toContainText('1360 g')
  await expect(beef).toContainText('cut into 2-inch chunks')

  // The food, what to do, how much and how long
  const steps = page.getByRole('region', { name: 'Instructions' })
  const brown = steps.getByRole('button', { name: /Brown the beef in batches/ })
  await expect(brown.locator('strong').first()).toHaveText('Brown the beef in batches')
  await expect(brown.locator('b')).toHaveText('8 min a batch')
  await expect(brown).toContainText('2 tbsp')
  await expect(steps.getByRole('button', { name: /Braise the beef/ }).locator('b')).toHaveText(['2½ hours', '30 seconds'])
  await expect(steps.getByRole('heading', { name: /While the beef braises/ })).toContainText('2½ hours')
  await expect(steps).toContainText('In the recipe’s own words')

  // Making ahead is no step, and it counts for no time
  const notes = steps.getByRole('region', { name: 'Notes' })
  await expect(notes.locator('strong')).toHaveText('Make ahead:')
  await expect(notes).toContainText('up to 2 days ahead')
  await expect(notes.getByRole('button')).toHaveCount(0)

  // Nothing sticks out on a phone
  const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)
  expect(fits).toBe(true)

  for (let i = 0; i < 6; i++) await page.getByRole('button', { name: 'Cook for one more' }).click()
  await expect(beef).toContainText('6 lb')
  await expect(brown).toContainText('¼ cup')

  await brown.click()
  await expect(brown).toHaveAttribute('aria-pressed', 'true')
  await expect(steps).toContainText('1 of 8 done')
  await page.reload()
  await expect(brown).toHaveAttribute('aria-pressed', 'true')

  // Each part of a step has its own box
  await page.getByRole('link', { name: 'Edit', exact: true }).click()
  await page.getByRole('button', { name: /^Instructions/ }).click()
  await expect(page.getByLabel('Step 3', { exact: true })).toHaveValue('Brown the beef in batches')
  await page.getByLabel('How long, step 3').fill('10 min a batch')
  const goesIn = page.getByLabel('What goes in, step 3. One to a line')
  await expect(goesIn).toHaveValue('3 lb beef chuck\n2 tsp kosher salt\n2 tbsp olive oil')
  await goesIn.fill('3 lb beef chuck\n2 tsp kosher salt\n3 tbsp olive oil')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(brown.locator('b')).toHaveText('10 min a batch')
  await expect(brown).toContainText('3 tbsp')
  await expect(facts).toContainText('3 h 15')
  await expect(notes).toContainText('up to 2 days ahead')
})
