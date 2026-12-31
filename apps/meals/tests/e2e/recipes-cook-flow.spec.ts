import { expect, type Page } from '@playwright/test'
import { authenticateTestMember, MEALS_BASE, openLibrary, test } from './helpers'

async function assertStickyGatherAfterDialog(page: Page) {
  const gatherSection = page.locator('#ingredients')
  const executeSection = page.getByRole('region', { name: 'Instructions' })

  const styles = await gatherSection.evaluate((el) => {
    const gatherStyle = getComputedStyle(el)
    const bodyStyle = getComputedStyle(document.body)
    return {
      gatherPosition: gatherStyle.position,
      bodyPosition: bodyStyle.position,
      bodyOverflow: bodyStyle.overflow,
      bodyOverflowY: bodyStyle.overflowY,
    }
  })
  expect(styles.gatherPosition).toBe('sticky')
  expect(styles.bodyPosition).not.toBe('fixed')
  expect(styles.bodyOverflow).not.toBe('hidden')
  expect(styles.bodyOverflowY).not.toBe('hidden')

  const initialGatherTop = await gatherSection.evaluate(
    (el) => el.getBoundingClientRect().top + window.scrollY,
  )
  const targetScrollY = initialGatherTop + 120

  const addedSpacer = await executeSection.evaluate((el, scrollTarget) => {
    const gather = document.getElementById('ingredients')
    const gatherHeight = gather?.getBoundingClientRect().height ?? 0
    const executeBottomDocY = el.getBoundingClientRect().bottom + window.scrollY
    const maxScroll = document.documentElement.scrollHeight - window.innerHeight
    if (maxScroll >= scrollTarget && executeBottomDocY >= scrollTarget + gatherHeight + 120) {
      return false
    }
    const spacer = document.createElement('div')
    spacer.style.height = '1200px'
    spacer.setAttribute('data-e2e-sticky-spacer', 'true')
    el.appendChild(spacer)
    return true
  }, targetScrollY)

  try {
    await page.evaluate((y) => {
      window.scrollTo({ top: y, behavior: 'instant' })
    }, targetScrollY)

    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(initialGatherTop)
    const pinnedTop = await gatherSection.evaluate((el) => el.getBoundingClientRect().top)
    expect(pinnedTop).toBeGreaterThanOrEqual(0)
    expect(pinnedTop).toBeLessThan(120)
  } finally {
    if (addedSpacer) {
      await executeSection.evaluate((el) => {
        el.querySelector('[data-e2e-sticky-spacer="true"]')?.remove()
      })
    }
    await page.evaluate(() => {
      window.scrollTo({ top: 0, behavior: 'instant' })
    })
  }
}

test.describe('Recipes library & cook flow', () => {
  test('filters stay in one row, take several picks, and are still on after opening a recipe', async ({
    page,
  }) => {
    await openLibrary(page)
    const chicken = page.getByRole('link', { name: /Skillet Lemon Herb Chicken Thighs/i })
    const pasta = page.getByRole('link', { name: /Garlicky Chicken & Cilantro Pasta/i })
    const sausage = page.getByRole('link', { name: /Sheet Pan Roasted Sausage & Peppers/i })
    const quick = page.getByRole('group', { name: 'Quick filters' })

    // One row that scrolls sideways, however many filters there are
    const tops = await quick
      .getByRole('button')
      .evaluateAll((chips) => new Set(chips.map((chip) => chip.getBoundingClientRect().top)).size)
    expect(tops).toBe(1)

    // Chicken, then chicken or pork
    await quick.getByRole('button', { name: /^Chicken/ }).click()
    await expect(chicken).toBeVisible()
    await expect(pasta).toBeVisible()
    await expect(sausage).toHaveCount(0)
    await quick.getByRole('button', { name: /^Pork/ }).click()
    await expect(sausage).toBeVisible()
    await expect(chicken).toBeVisible()

    // Hands-on time: chicken 20, sausage 15, pasta 25
    await quick.getByRole('button', { name: '20 min or less' }).click()
    await expect(pasta).toHaveCount(0)
    await expect(chicken).toBeVisible()
    await expect(sausage).toBeVisible()

    // Look at one, come back, and the picks are still there
    await chicken.click()
    await expect(
      page.getByRole('heading', { name: 'Skillet Lemon Herb Chicken Thighs', level: 1 }),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Back' }).click()
    await expect(quick.getByRole('button', { name: /^Chicken/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(quick.getByRole('button', { name: '20 min or less' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(pasta).toHaveCount(0)
    await page.getByRole('button', { name: 'Clear', exact: true }).click()
    await expect(pasta).toBeVisible()

    // The rest are behind Filters, which says how many recipes are left
    await page.getByRole('button', { name: 'Filters', exact: true }).click()
    const filters = page.getByRole('dialog', { name: 'Filters' })
    await filters.getByRole('button', { name: 'Sheet Pan', exact: true }).click()
    await filters.getByRole('button', { name: 'Show 1 recipe' }).click()
    await expect(filters).toBeHidden()
    await expect(sausage).toBeVisible()
    await expect(chicken).toHaveCount(0)

    // Search looks at ingredients too, and nothing found says why
    await page.getByRole('button', { name: 'Clear', exact: true }).click()
    const search = page.getByLabel('Search recipes by name or ingredient')
    await search.fill('cilantro')
    await expect(pasta).toBeVisible()
    await expect(chicken).toHaveCount(0)
    await search.fill('okra')
    await expect(page.getByRole('heading', { name: 'No recipes match' })).toBeVisible()
    await page.getByRole('button', { name: 'Clear the search' }).last().click()
    await expect(chicken).toBeVisible()

    // Foods we avoid: a label on each, and a filter to leave them out
    await page.getByRole('button', { name: 'Settings' }).click()
    const settings = page.getByRole('dialog', { name: 'Settings' })
    await settings.getByRole('button', { name: 'Gluten', exact: true }).click()
    await settings.getByRole('button', { name: 'Close' }).click()
    await expect(settings).toBeHidden()
    await expect(page.getByText(/Contains Gluten/i)).toHaveCount(3)
    await page.getByRole('button', { name: 'Filters', exact: true }).click()
    await filters.getByRole('button', { name: 'Hide recipes with them' }).click()
    await filters.getByRole('button', { name: 'Show 2 recipes' }).click()
    await expect(sausage).toBeVisible()
    await expect(chicken).toHaveCount(0)
  })

  test('adds a recipe by hand, then edits a step without losing its amounts', async ({ page }) => {
    await openLibrary(page)
    await page.getByRole('button', { name: 'Add recipe' }).click()
    const add = page.getByRole('dialog', { name: 'Add a recipe' })
    await add.getByRole('button', { name: 'Type' }).click()
    await add.getByLabel('Name').fill('Weeknight Lentil Soup')
    await add.getByLabel(/^Ingredients/).fill('1 cup red lentils\n2 tbsp olive oil')
    await add
      .getByLabel(/^Steps/)
      .fill('Warm 2 tbsp olive oil in a pot.\nAdd the lentils and simmer for 20 minutes.')
    await add.getByRole('button', { name: 'Times and other details' }).click()
    await add.getByLabel('Serves').fill('4')
    await add.getByLabel('Hands-on').fill('10')
    await add.getByLabel('Main ingredient').selectOption('Vegetarian')
    await add.getByRole('button', { name: 'Save the recipe' }).click()

    await expect(page.getByRole('heading', { name: 'Weeknight Lentil Soup', level: 1 })).toBeVisible()
    const steps = page.getByRole('region', { name: 'Instructions' })
    // On the page the amount sits under the step, not inside the sentence
    await expect(steps).toContainText('Warm the olive oil in a pot.')
    await expect(steps).toContainText('2 tbsp olive oil')

    await page.getByRole('link', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Hands-on').fill('15')
    await page.getByRole('button', { name: /^Instructions/ }).click()
    // Plain words, with none of the marks the app keeps
    await expect(page.getByLabel('Step 1', { exact: true })).toHaveValue('Warm 2 tbsp olive oil in a pot.')
    await page.getByLabel('Step 1', { exact: true }).fill('Warm 2 tbsp olive oil in a big pot.')
    await page.getByRole('button', { name: 'Add a step' }).click()
    await page.getByLabel('Step 3', { exact: true }).fill('Serve with lemon.')
    await page.getByRole('button', { name: 'Save', exact: true }).click()

    await expect(steps).toContainText('Warm the olive oil in a big pot.')
    await expect(steps).toContainText('Serve with lemon.')
    await expect(page.getByRole('region', { name: 'Time and servings' })).toContainText('15')
    for (let i = 0; i < 4; i++) await page.getByRole('button', { name: 'Cook for one more' }).click()
    await expect(steps).toContainText(/(4 tbsp|¼ cup) olive oil/)
  })

  test('cooking from a recipe: photos, people, crossing off, original, family note and answer', async ({
    page,
  }) => {
    await openLibrary(page)
    await page.getByRole('link', { name: /Skillet Lemon Herb Chicken Thighs/i }).click()
    const title = page.getByRole('heading', { name: 'Skillet Lemon Herb Chicken Thighs', level: 1 })
    await expect(title).toBeVisible()

    // Photo opens full screen, moves with buttons and keys, and closes
    await page.getByRole('button', { name: 'Open the 2 photos' }).click()
    const lightbox = page.getByRole('dialog', { name: /photo viewer/i })
    await expect(lightbox.getByText('1 / 2')).toBeVisible()
    await lightbox.getByRole('button', { name: 'Next photo' }).click()
    await expect(lightbox.getByText('2 / 2')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await expect(lightbox.getByText('1 / 2')).toBeVisible()
    await lightbox.getByRole('button', { name: 'Close photo' }).click()
    await expect(lightbox).toBeHidden()

    const ingredients = page.getByRole('region', { name: 'Ingredients' })
    const instructions = page.getByRole('region', { name: 'Instructions' })
    const viewportWidth = page.viewportSize()?.width ?? 1280
    if (viewportWidth >= 680) await assertStickyGatherAfterDialog(page)
    else expect(await ingredients.evaluate((el) => getComputedStyle(el).position)).not.toBe('sticky')

    // Ingredients are listed under the step they go into, not inside the sentence
    const chicken = ingredients.getByRole('button', { name: /boneless chicken thighs/i })
    const flour = ingredients.getByRole('button', { name: /all-purpose flour/i })
    const step1 = instructions.getByRole('button', { name: /Coat the chicken/i })
    await expect(chicken).toContainText('1 lb')
    await expect(flour).toContainText('125 g')
    await expect(step1).toContainText('Pat the boneless chicken thighs dry')
    await expect(step1).toContainText('1 cup all-purpose flour')
    // A tip the original never gave is not shown
    await expect(page.getByText(/keeps the crust crisp/i)).toHaveCount(0)

    // From 4 people to 8, every amount follows
    const more = page.getByRole('button', { name: 'Cook for one more' })
    for (let i = 0; i < 4; i++) await more.click()
    await expect(page.getByRole('region', { name: 'Time and servings' })).toContainText('8')
    await expect(chicken).toContainText('2 lbs')
    await expect(flour).toContainText('250 g')
    await expect(step1).toContainText('2 cups all-purpose flour')

    // Crossed-off items survive leaving the page
    await chicken.click()
    await step1.click()
    await expect(ingredients).toContainText('1 of 5 ready')
    await expect(instructions).toContainText('1 of 3 done')
    await page.reload()
    await expect(chicken).toHaveAttribute('aria-pressed', 'true')
    await expect(step1).toHaveAttribute('aria-pressed', 'true')
    await expect(chicken.locator('strong')).toHaveCSS('text-decoration-line', 'line-through')
    await instructions.getByRole('button', { name: 'Clear the marks' }).click()
    await expect(chicken).toHaveAttribute('aria-pressed', 'false')

    // The original is one tap away
    await page.getByRole('button', { name: 'Original recipe' }).click()
    const originalDialog = page.getByRole('dialog', { name: 'Original recipe' })
    const originalText = (await originalDialog.locator('pre').textContent()) ?? ''
    expect(originalText).toContain('- 1 lb boneless chicken thighs')
    expect(originalText).toContain('Directions:')
    await page.keyboard.press('Escape')
    await expect(originalDialog).toBeHidden()

    // What did you think? Tapping the chosen answer again takes it back
    const loved = page.getByRole('button', { name: 'Loved it' })
    await loved.click()
    await expect(loved).toHaveAttribute('aria-pressed', 'true')
    await page.getByRole('button', { name: 'Okay' }).click()
    await expect(loved).toHaveAttribute('aria-pressed', 'false')
    await page.getByRole('button', { name: 'Okay' }).click()
    await expect(page.getByRole('button', { name: 'Okay' })).toHaveAttribute('aria-pressed', 'false')

    // Family note
    await page.getByRole('button', { name: 'Add a family note' }).click()
    await page.getByRole('textbox', { name: 'Family note' }).fill('Kids loved extra lemon zest.')
    await page.getByRole('button', { name: 'Save note' }).click()
    await expect(page.getByRole('region', { name: 'Family note' })).toContainText('extra lemon zest')

    // Editing the title keeps the note and the original
    await page.getByRole('link', { name: 'Edit', exact: true }).click()
    await page.getByLabel('Name', { exact: true }).fill('Skillet Lemon Herb Chicken Thighs (House Favorite)')
    await page.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(
      page.getByRole('heading', { name: /House Favorite/, level: 1 }),
    ).toBeVisible()
    await expect(page.getByRole('region', { name: 'Family note' })).toContainText('extra lemon zest')
    await page.getByRole('button', { name: 'Original recipe' }).click()
    expect(await originalDialog.locator('pre').textContent()).toBe(originalText)
  })

  test('the number of people is saved with a planned dinner, and Back returns to where she was', async ({
    page,
  }) => {
    await openLibrary(page)
    await page.getByRole('link', { name: /Sunday Chicken Pot Pie/i }).click()
    await page.getByRole('button', { name: 'Add to this week' }).click()
    await expect(page.getByText('On this week’s plan')).toBeVisible()
    await page.getByRole('button', { name: 'Cook for one fewer' }).click()
    await page.getByRole('button', { name: 'Cook for one fewer' }).click()
    const serves = page.getByRole('region', { name: 'Time and servings' })
    await expect(serves).toContainText('4')

    await page.getByRole('link', { name: 'Back' }).click()
    await expect(page.getByRole('heading', { name: 'Recipes', level: 1 })).toBeVisible()
    await page.getByRole('link', { name: /Sunday Chicken Pot Pie/i }).click()
    await expect(serves).toContainText('4')
    await expect(page.getByRole('button', { name: 'Back to the recipe’s 6' })).toBeVisible()

    // Once she scrolls to cooking, the button is out of the way and the bar names the recipe
    await page.locator('#instructions').evaluate((el) => el.scrollIntoView())
    await expect(page.getByRole('button', { name: 'Take it off' })).toBeHidden()
    await expect(page.getByRole('banner')).toContainText('Sunday Chicken Pot Pie')
  })

  test('asks the phone to keep the screen on, and lets go when the recipe closes', async ({ page }) => {
    await page.addInitScript(() => {
      const log: string[] = []
      ;(window as unknown as { wakeLog: string[] }).wakeLog = log
      Object.defineProperty(navigator, 'wakeLock', {
        configurable: true,
        value: {
          request: async () => {
            log.push('on')
            return { released: false, release: async () => void log.push('off') }
          },
        },
      })
    })
    await openLibrary(page)
    await page.getByRole('link', { name: /Sunday Chicken Pot Pie/i }).click()
    const log = () => page.evaluate(() => (window as unknown as { wakeLog: string[] }).wakeLog)
    await expect.poll(log).toEqual(['on'])
    await page.getByRole('link', { name: 'Back' }).click()
    await expect.poll(log).toEqual(['on', 'off'])
  })

  test('Original recipe drawer light-dismisses via backdrop click and Escape when closedBy is undefined (Safari fallback)', async ({
    page,
  }) => {
    // Emulate Safari where HTMLDialogElement.prototype.closedBy is missing (and verify natively on WebKit)
    await page.addInitScript(() => {
      delete (HTMLDialogElement.prototype as { closedBy?: unknown }).closedBy
    })
    // Ensure a wide viewport so the drawer exposes backdrop area to the left of the panel
    await page.setViewportSize({ width: 1280, height: 800 })
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/recipes/recipe-chicken`)
    await expect(
      page.getByRole('heading', { name: 'Skillet Lemon Herb Chicken Thighs', level: 1 }),
    ).toBeVisible()

    const hasNativeClosedBy = await page.evaluate(() => 'closedBy' in HTMLDialogElement.prototype)
    expect(hasNativeClosedBy).toBe(false)

    // Open drawer and confirm clicking inside does NOT close it
    await page.getByRole('button', { name: 'Original recipe' }).click()
    const originalDialog = page.getByRole('dialog', { name: 'Original recipe' })
    await expect(originalDialog).toBeVisible()
    await originalDialog.locator('pre').click()
    await expect(originalDialog).toBeVisible()

    // Click backdrop outside the drawer box -> closes via fallback listener
    await page.mouse.click(40, 200)
    await expect(originalDialog).toBeHidden()

    // Re-open and confirm Escape closes it
    await page.getByRole('button', { name: 'Original recipe' }).click()
    await expect(originalDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(originalDialog).toBeHidden()

    await assertStickyGatherAfterDialog(page)
  })

  test('legacy un-normalized recipe renders immediately with a way to format it', async ({
    page,
  }) => {
    await openLibrary(page)
    await page.getByRole('link', { name: /Sheet Pan Roasted Sausage & Peppers/i }).click()

    await expect(
      page.getByRole('heading', { name: 'Sheet Pan Roasted Sausage & Peppers', level: 1 }),
    ).toBeVisible()

    // Ingredients and steps are immediately readable without waiting for AI formatting
    const gatherSection = page.locator('#ingredients')
    const executeSection = page.getByRole('region', { name: 'Instructions' })
    await expect(gatherSection).toContainText('1 lb')
    await expect(gatherSection).toContainText('italian sausage')
    await expect(gatherSection).toContainText('bell pepper')
    await expect(executeSection).toContainText('Preheat the oven to 425°F')
    await expect(executeSection).toContainText('roast 25 to 30 minutes until browned')

    // The opt-in "Format this recipe" link is present and transitions status cleanly
    const formatButton = page.getByRole('button', { name: 'Format this recipe' })
    await expect(formatButton).toBeVisible()
    await formatButton.click()
    await expect(page.getByText('Putting this recipe in your format…')).toBeVisible()
  })

  test('narrow mobile viewport (390x844) reveals sticky Ingredients ↑ jump-pill and scrolls back to Gather', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await authenticateTestMember(page.context())
    await page.goto(`${MEALS_BASE}/recipes/recipe-chicken`)
    await expect(
      page.getByRole('heading', { name: 'Skillet Lemon Herb Chicken Thighs', level: 1 }),
    ).toBeVisible()

    const jumpPill = page.getByRole('button', { name: /^Ingredients/ })
    await expect(jumpPill).toBeHidden()

    // Ensure enough vertical scroll depth below Execute so Gather can scroll fully above the viewport
    const needsExtraScrollRoom = await page.evaluate(() => {
      const gather = document.getElementById('ingredients')
      if (!gather) return false
      const gatherBottomDocY = gather.getBoundingClientRect().bottom + window.scrollY
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      return maxScroll <= gatherBottomDocY
    })
    if (needsExtraScrollRoom) {
      await page.evaluate(() => {
        const spacer = document.createElement('div')
        spacer.style.height = '600px'
        spacer.setAttribute('data-e2e-scroll-spacer', 'true')
        document.querySelector('main')?.appendChild(spacer)
      })
    }

    // Scroll down into the Execute steps past Gather
    await page.evaluate(() => {
      const gather = document.getElementById('ingredients')
      if (!gather) return
      const targetY = gather.getBoundingClientRect().bottom + window.scrollY + 120
      window.scrollTo({ top: targetY, behavior: 'instant' })
    })

    await expect(jumpPill).toBeVisible()
    const pillPosition = await jumpPill.evaluate((el) => getComputedStyle(el).position)
    expect(pillPosition).toBe('fixed')

    // Clicking the jump-pill scrolls Gather back into view and hides the pill
    await jumpPill.click()
    await expect(jumpPill).toBeHidden()
    const getGatherTop = () =>
      page.locator('#ingredients').evaluate((el) => el.getBoundingClientRect().top)
    await expect.poll(getGatherTop).toBeGreaterThanOrEqual(0)
    await expect.poll(getGatherTop).toBeLessThan(200)
  })

  test('narrow mobile viewport (360x800) keeps CaptureDialog and OriginalTextDrawer unclipped with zero horizontal scroll', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 360, height: 800 })
    await openLibrary(page)

    const assertDialogUnclipped = async (opts: { checkUrlInput?: boolean } = {}) => {
      const metrics = await page.evaluate((checkUrlInput) => {
        const dialog = document.querySelector('dialog[open]')
        if (!dialog) return null
        const panel = dialog.querySelector('.meals-dialog__panel') as HTMLElement | null
        const h1 = dialog.querySelector('header h1, header h2')
        const sub = dialog.querySelector('header p')
        const urlInput = checkUrlInput ? dialog.querySelector('#add-link') : null

        const dRect = dialog.getBoundingClientRect()
        const hRect = h1?.getBoundingClientRect() ?? null
        const sRect = sub?.getBoundingClientRect() ?? null
        const uRect = urlInput?.getBoundingClientRect() ?? null

        return {
          dialogScrollWidth: dialog.scrollWidth,
          dialogClientWidth: dialog.clientWidth,
          panelScrollWidth: panel?.scrollWidth ?? 0,
          panelClientWidth: panel?.clientWidth ?? 0,
          panelScrollLeft: panel?.scrollLeft ?? 0,
          dialogLeft: dRect.left,
          dialogRight: dRect.right,
          h1Left: hRect?.left ?? null,
          subLeft: sRect?.left ?? null,
          urlInputLeft: uRect?.left ?? null,
          urlInputRight: uRect?.right ?? null,
        }
      }, Boolean(opts.checkUrlInput))

      expect(metrics).not.toBeNull()
      if (!metrics) return
      expect(metrics.panelScrollWidth).toBeLessThanOrEqual(metrics.panelClientWidth)
      expect(metrics.panelScrollLeft).toBe(0)
      expect(metrics.dialogScrollWidth).toBeLessThanOrEqual(metrics.dialogClientWidth)
      expect(metrics.h1Left).not.toBeNull()
      expect(metrics.h1Left!).toBeGreaterThanOrEqual(metrics.dialogLeft)
      if (metrics.subLeft !== null) {
        expect(metrics.subLeft).toBeGreaterThanOrEqual(metrics.dialogLeft)
      }
      if (opts.checkUrlInput) {
        expect(metrics.urlInputLeft).not.toBeNull()
        expect(metrics.urlInputRight).not.toBeNull()
        expect(metrics.urlInputLeft!).toBeGreaterThanOrEqual(metrics.dialogLeft)
        expect(metrics.urlInputRight!).toBeLessThanOrEqual(metrics.dialogRight)
      }
    }

    // Open Add a recipe and look at all the ways to add one
    await page.getByRole('button', { name: 'Add recipe' }).click()
    const captureDialog = page.getByRole('dialog', { name: 'Add a recipe' })
    await expect(captureDialog).toBeVisible()
    await assertDialogUnclipped({ checkUrlInput: true })

    for (const way of ['PDF', 'Photo', 'Paste']) {
      await captureDialog.getByRole('button', { name: way }).click()
      await assertDialogUnclipped()
    }

    await captureDialog.getByRole('button', { name: 'Type' }).click()
    await assertDialogUnclipped()

    await page.keyboard.press('Escape')
    await expect(captureDialog).toBeHidden()

    // Also inspect OriginalTextDrawer at 360px
    await page.goto(`${MEALS_BASE}/recipes/recipe-chicken`)
    await expect(
      page.getByRole('heading', { name: 'Skillet Lemon Herb Chicken Thighs', level: 1 }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Original recipe' }).click()
    const originalDialog = page.getByRole('dialog', { name: 'Original recipe' })
    await expect(originalDialog).toBeVisible()
    await assertDialogUnclipped()
  })
})
