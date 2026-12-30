import { expect, test, type Page } from '@playwright/test'
import { authenticateTestMember, MEALS_BASE, openLibrary } from './helpers'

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
  // A screen can look right while it is stuck redrawing itself, so any error on the page fails.
  let pageErrors: string[] = []
  test.beforeEach(({ page }) => {
    pageErrors = []
    page.on('pageerror', (error) => pageErrors.push(error.message))
  })
  test.afterEach(() => {
    expect(pageErrors).toEqual([])
  })

  test('filters library by search, Active Time, Equipment, and Dietary Exclusions', async ({
    page,
  }) => {
    await openLibrary(page)

    const chickenCard = page.getByRole('link', { name: /Skillet Lemon Herb Chicken Thighs/i })
    const pastaCard = page.getByRole('link', { name: /Garlicky Chicken & Cilantro Pasta/i })
    const sausageCard = page.getByRole('link', { name: /Sheet Pan Roasted Sausage & Peppers/i })

    await expect(chickenCard).toBeVisible()
    await expect(pastaCard).toBeVisible()
    await expect(sausageCard).toBeVisible()

    // Meat & Protein filter: Chicken shows Chicken + Pasta; Pork shows Sausage
    const proteinGroup = page.getByRole('group', { name: 'Filter by meat or protein' })
    await proteinGroup.getByRole('button', { name: 'Chicken', exact: true }).click()
    await expect(chickenCard).toBeVisible()
    await expect(pastaCard).toBeVisible()
    await expect(sausageCard).toBeHidden()

    await proteinGroup.getByRole('button', { name: 'Pork', exact: true }).click()
    await expect(sausageCard).toBeVisible()
    await expect(chickenCard).toBeHidden()
    await expect(pastaCard).toBeHidden()

    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(chickenCard).toBeVisible()
    await expect(pastaCard).toBeVisible()
    await expect(sausageCard).toBeVisible()

    // Search by ingredient ("cilantro")
    const searchInput = page.getByLabel('Search recipes by title or ingredient')
    await searchInput.fill('cilantro')
    await expect(pastaCard).toBeVisible()
    await expect(chickenCard).toBeHidden()
    await expect(sausageCard).toBeHidden()

    await page.getByRole('button', { name: 'Clear search' }).click()
    await expect(chickenCard).toBeVisible()
    await expect(sausageCard).toBeVisible()

    // Active Time filter: <= 20m (Chicken = 20m, Sausage = 15m, Pasta = 25m)
    await page.getByRole('button', { name: '≤ 20m' }).click()
    await expect(chickenCard).toBeVisible()
    await expect(sausageCard).toBeVisible()
    await expect(pastaCard).toBeHidden()

    // Combine with Equipment filter ("Sheet Pan" -> only Sausage)
    await page.getByRole('button', { name: 'Sheet Pan', exact: true }).click()
    await expect(sausageCard).toBeVisible()
    await expect(chickenCard).toBeHidden()

    await page.getByRole('button', { name: 'Clear filters' }).click()
    await expect(chickenCard).toBeVisible()
    await expect(pastaCard).toBeVisible()
    await expect(sausageCard).toBeVisible()

    // Enable a Dietary Exclusion ("Gluten") in Household Settings and verify filter toggle
    await page.getByRole('button', { name: 'Household Settings' }).click()
    const settingsDialog = page.getByRole('dialog', { name: 'Household Settings' })
    await expect(settingsDialog).toBeVisible()
    await settingsDialog.getByRole('button', { name: 'Gluten', exact: true }).click()
    await settingsDialog.getByRole('button', { name: 'Close' }).click()
    await expect(settingsDialog).toBeHidden()

    // All three gluten-containing recipes show gentle flag; Sausage does not
    await expect(page.getByText(/Contains Gluten/i)).toHaveCount(3)
    await page.getByRole('button', { name: /Hide excluded \(3\)/i }).click()
    await expect(sausageCard).toBeVisible()
    await expect(chickenCard).toBeHidden()
    await expect(pastaCard).toBeHidden()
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
    await page.getByLabel('Title').fill('Skillet Lemon Herb Chicken Thighs (House Favorite)')
    await page.getByRole('button', { name: 'Save Changes' }).first().click()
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
        const h1 = dialog.querySelector('header h1')
        const sub = dialog.querySelector('header p')
        const urlInput = checkUrlInput ? dialog.querySelector('#capture-url-input') : null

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

    // Open Add a Recipe modal and inspect all 3 tabs
    await page.getByRole('button', { name: /add recipe/i }).first().click()
    const captureDialog = page.getByRole('dialog', { name: 'Add a Recipe' })
    await expect(captureDialog).toBeVisible()
    await assertDialogUnclipped({ checkUrlInput: true })

    await captureDialog.getByRole('tab', { name: 'Paste Text' }).click()
    await assertDialogUnclipped()

    await captureDialog.getByRole('tab', { name: 'Manual' }).click()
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
