import { expect, type Page } from '@playwright/test'
import { makePdf, twoColumnPie } from '../make-pdf'
import { openLibrary, test } from './helpers'

const pdf = (buffer: Uint8Array, name = 'Pot pie.pdf') => ({
  name,
  mimeType: 'application/pdf',
  buffer: Buffer.from(buffer),
})
const PHOTO = 'static/icon-192.png'

async function openAdd(page: Page, way: 'PDF' | 'Photo') {
  await openLibrary(page)
  await page.getByRole('button', { name: 'Add recipe' }).click()
  const add = page.getByRole('dialog', { name: 'Add a recipe' })
  await add.getByRole('button', { name: way, exact: true }).click()
  return add
}

test.describe('adding a recipe from a PDF', () => {
  test('reads it, lets her look it over, and keeps the original', async ({ page }) => {
    const add = await openAdd(page, 'PDF')
    const save = add.getByRole('button', { name: 'Save the recipe' })
    await expect(save).toBeDisabled()

    await add.getByLabel('Choose a PDF').setInputFiles(pdf(twoColumnPie()))
    await expect(add.getByText('Pot pie.pdf')).toBeVisible()
    await expect(add.getByLabel('Name')).toHaveValue('Chicken Pot Pie')
    // The filling comes first and whole, then the dough
    await expect(add.getByLabel('What the PDF says')).toHaveValue(
      /FILLING\n2 lb chicken thighs, cut into bite-size pieces\n1½ tbsp olive oil\n¾ tsp kosher salt\n\nDOUGH\n3 cups all-purpose flour/,
    )
    await add.getByLabel('Name').fill('Sunday Pot Pie')
    await save.click()

    await expect(page.getByRole('heading', { name: 'Sunday Pot Pie', level: 1 })).toBeVisible()
    await page.getByRole('button', { name: 'Original recipe' }).click()
    await expect(page.getByRole('dialog', { name: 'Original recipe' })).toContainText(
      '3. Fill the dough and bake at 400°F for 45 minutes.',
    )
  })

  test('says what is wrong with a scan, and takes another PDF after it', async ({ page }) => {
    const add = await openAdd(page, 'PDF')
    await add.getByLabel('Choose a PDF').setInputFiles(pdf(makePdf(['picture']), 'scan.pdf'))
    await expect(add.getByRole('alert')).toContainText('picture of a recipe')
    await expect(add.getByRole('button', { name: 'Save the recipe' })).toBeDisabled()

    await add.getByLabel('Choose a PDF').setInputFiles(pdf(twoColumnPie()))
    await expect(add.getByLabel('Name')).toHaveValue('Chicken Pot Pie')
    await expect(add.getByRole('alert')).toHaveCount(0)
  })
})

test.describe('adding a recipe from photos', () => {
  test('reads two pages, says where to look, and keeps the photos', async ({ page }) => {
    let photosSent = 0
    await page.route('**/api/read-photos', async (route) => {
      photosSent = route.request().postDataBuffer()!.toString('latin1').split('name="photo"').length - 1
      await route.fulfill({
        json: {
          title: 'Butter Rolls',
          text: 'Butter Rolls\n\n3¼ cups flour\n[?] tsp salt\n\n1. Knead for 8 minutes.',
          problems: [],
        },
      })
    })
    let uploads = 0
    await page.route('**/api/uploads', (route) =>
      route.fulfill({ json: { url: `/protected/meals/api/uploads/page-${++uploads}.jpg` } }),
    )
    await page.route('**/api/uploads/page-*', (route) => route.fulfill({ path: PHOTO }))

    const add = await openAdd(page, 'Photo')
    await expect(add.getByRole('button', { name: 'Read the photo' })).toBeDisabled()
    await add.getByLabel('Choose photos').setInputFiles([PHOTO, PHOTO])
    await add.getByLabel('Choose more').setInputFiles(PHOTO)
    await expect(add.getByRole('img', { name: /^Page \d$/ })).toHaveCount(3)
    await add.getByRole('button', { name: 'Remove page 2' }).click()
    await expect(add.getByRole('img', { name: /^Page \d$/ })).toHaveCount(2)

    await add.getByRole('button', { name: 'Read the 2 photos' }).click()
    await expect(add.getByText('One word was hard to read')).toBeVisible()
    expect(photosSent).toBe(2)
    await expect(add.getByLabel('Name')).toHaveValue('Butter Rolls')
    await add
      .getByLabel('What the photos say')
      .fill('Butter Rolls\n\n3¼ cups flour\n2 tsp salt\n\n1. Knead for 8 minutes.')
    await add.getByRole('button', { name: 'Save the recipe' }).click()

    await expect(page.getByRole('heading', { name: 'Butter Rolls', level: 1 })).toBeVisible()
    expect(uploads).toBe(2)
    await expect(page.getByRole('button', { name: 'Open the 2 photos' })).toBeVisible()
    await page.getByRole('button', { name: 'Original recipe' }).click()
    await expect(page.getByRole('dialog', { name: 'Original recipe' })).toContainText('2 tsp salt')
  })

  test('says when a photo is too blurry and keeps it, so nothing has to be picked again', async ({
    page,
  }) => {
    await page.route('**/api/read-photos', (route) =>
      route.fulfill({ status: 422, json: { error: 'This photo is too hard to read.' } }),
    )
    const add = await openAdd(page, 'Photo')
    await add.getByLabel('Take a photo').setInputFiles(PHOTO)
    await add.getByRole('button', { name: 'Read the photo' }).click()
    await expect(add.getByRole('alert')).toHaveText('This photo is too hard to read.')
    await expect(add.getByRole('img', { name: 'Page 1' })).toBeVisible()
    await expect(add.getByRole('button', { name: 'Read the photo' })).toBeEnabled()
  })
})
