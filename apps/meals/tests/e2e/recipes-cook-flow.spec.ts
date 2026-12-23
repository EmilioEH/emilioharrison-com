import { expect, test, type Page } from '@playwright/test'
import { authenticateTestMember, MEALS_BASE, openLibrary } from './helpers'

async function assertStickyGatherAfterDialog(page: Page) {
  const gatherSection = page.locator('#gather-section')
  const executeSection = page.getByRole('region', { name: 'Execute' })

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
    const gather = document.getElementById('gather-section')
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

    // Both gluten-containing recipes show gentle flag; Sausage does not
    await expect(page.getByText(/Contains Gluten/i)).toHaveCount(2)
    await page.getByRole('button', { name: /Hide excluded \(2\)/i }).click()
    await expect(sausageCard).toBeVisible()
    await expect(chickenCard).toBeHidden()
    await expect(pastaCard).toBeHidden()
  })

  test('normalized recipe: sticky Gather rail, 2x scaling, dimming, Original text, Pinned Note, and Edit preserving Original text', async ({
    page,
  }) => {
    await openLibrary(page)
    await page.getByRole('link', { name: /Skillet Lemon Herb Chicken Thighs/i }).click()
    await expect(
      page.getByRole('heading', { name: 'Skillet Lemon Herb Chicken Thighs', level: 1 }),
    ).toBeVisible()

    // Verify Protein renders in spec bar and hero photo opens full-screen PhotoLightbox
    await expect(page.getByRole('region', { name: 'Recipe specifications' })).toContainText(
      'Chicken',
    )
    const heroButton = page.getByRole('button', { name: /Open full-screen photo gallery/i })
    await expect(heroButton).toBeVisible()
    await heroButton.click()

    const lightbox = page.getByRole('dialog', { name: /photo viewer/i })
    await expect(lightbox).toBeVisible()
    await expect(lightbox.getByText('1 / 2')).toBeVisible()
    await lightbox.getByRole('button', { name: 'Next photo' }).click()
    await expect(lightbox.getByText('2 / 2')).toBeVisible()
    await page.keyboard.press('ArrowLeft')
    await expect(lightbox.getByText('1 / 2')).toBeVisible()
    await lightbox.getByRole('button', { name: 'Close photo' }).click()
    await expect(lightbox).toBeHidden()

    // Open straight to photo 2 via thumbnail strip and dismiss with Escape
    await page.getByRole('button', { name: 'Open photo 2 of 2' }).click()
    await expect(lightbox).toBeVisible()
    await expect(lightbox.getByText('2 / 2')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(lightbox).toBeHidden()

    const gatherSection = page.locator('#gather-section')
    const executeSection = page.getByRole('region', { name: 'Execute' })
    await expect(gatherSection).toBeVisible()
    await expect(executeSection).toBeVisible()

    // Wide-screen (>= 900px) uses sticky Gather rail; narrow viewport stacks statically
    const viewportWidth = page.viewportSize()?.width ?? 1280
    const gatherPosition = await gatherSection.evaluate((el) => getComputedStyle(el).position)
    if (viewportWidth >= 900) {
      expect(gatherPosition).toBe('sticky')
      await assertStickyGatherAfterDialog(page)
    } else {
      expect(gatherPosition).not.toBe('sticky')
    }

    // Baseline 1x quantities in Gather (including USDA gram hint on flour) and Execute inline chips
    const flourRow = gatherSection.getByRole('button', { name: /all-purpose flour/i })
    const chickenRow = gatherSection.getByRole('button', { name: /boneless chicken thighs/i })
    const saltRow = gatherSection.getByRole('button', { name: /kosher salt/i })
    const step1 = executeSection.getByRole('button', { name: /Coat the chicken/i })
    const step2 = executeSection.getByRole('button', { name: /Sear until golden/i })
    const step3 = executeSection.getByRole('button', { name: /Soften the onion/i })

    await expect(page.getByText('4 servings')).toBeVisible()
    await expect(chickenRow).toContainText('1 lb')
    await expect(flourRow).toContainText('1 cup')
    await expect(flourRow).toContainText('(125g)')
    await expect(saltRow).toContainText('½ tsp')
    await expect(step1).toContainText('1 lb')
    await expect(step1).toContainText('1 cup')
    await expect(step1).toContainText('1/2 tsp')
    await expect(step2).toContainText('2 tbsp')

    // Tap 2x and confirm BOTH Gather quantities (with USDA gram hint) AND inline step quantities double
    await page.getByRole('group', { name: 'Scale recipe' }).getByRole('button', { name: '2×' }).click()
    await expect(page.getByText('8 servings')).toBeVisible()
    await expect(chickenRow).toContainText('2 lbs')
    await expect(flourRow).toContainText('2 cups')
    await expect(flourRow).toContainText('(250g)')
    await expect(saltRow).toContainText('1 tsp')
    await expect(step1).toContainText('2 lbs')
    await expect(step1).toContainText('2 cups')
    await expect(step1).toContainText('1 tsp')
    await expect(step2).toContainText('4 tbsp')
    await expect(step3).toContainText('2 yellow onion')

    // Tap an ingredient & step to dim
    await chickenRow.click()
    await expect(chickenRow).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(() => chickenRow.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.6)

    await step1.click()
    await expect(step1).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(() => step1.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.6)

    // Open "Original text" drawer, verify verbatim content, dismiss via Escape
    await page.getByRole('button', { name: 'Original text' }).click()
    const originalDialog = page.getByRole('dialog', { name: 'Original text' })
    await expect(originalDialog).toBeVisible()
    const originalPre = originalDialog.locator('pre')
    const initialOriginalText = (await originalPre.textContent()) ?? ''
    expect(initialOriginalText).toContain('Skillet Lemon Herb Chicken Thighs')
    expect(initialOriginalText).toContain('- 1 lb boneless chicken thighs')
    expect(initialOriginalText).toContain('Directions:')

    await page.keyboard.press('Escape')
    await expect(originalDialog).toBeHidden()

    // On wide viewports, re-open and dismiss via backdrop click, then verify sticky Gather rail still pins
    if (viewportWidth >= 900) {
      await page.getByRole('button', { name: 'Original text' }).click()
      await expect(originalDialog).toBeVisible()
      await page.mouse.click(40, 200)
      await expect(originalDialog).toBeHidden()
      await assertStickyGatherAfterDialog(page)
    }

    // Edit Pinned Family Note in place and confirm it persists across navigation
    const noteInput = page.getByRole('textbox', { name: 'Pinned Family Notes' })
    await noteInput.fill('Kids loved extra lemon zest over the crispy skin.')
    await noteInput.blur()
    await expect(page.getByText('Note saved')).toBeVisible()

    // Open Edit View, modify title, save, and verify Original text remains verbatim & unchanged
    await page.getByRole('link', { name: 'Edit', exact: true }).click()
    await expect(page.getByLabel('Title')).toBeVisible()
    await page.getByLabel('Title').fill('Skillet Lemon Herb Chicken Thighs (House Favorite)')
    await page.getByRole('button', { name: 'Save Changes' }).first().click()

    await expect(
      page.getByRole('heading', {
        name: 'Skillet Lemon Herb Chicken Thighs (House Favorite)',
        level: 1,
      }),
    ).toBeVisible()
    await expect(page.getByRole('textbox', { name: 'Pinned Family Notes' })).toHaveValue(
      'Kids loved extra lemon zest over the crispy skin.',
    )

    await page.getByRole('button', { name: 'Original text' }).click()
    await expect(originalDialog).toBeVisible()
    expect(await originalDialog.locator('pre').textContent()).toBe(initialOriginalText)
    await page.keyboard.press('Escape')
    await expect(originalDialog).toBeHidden()
  })

  test('Original text drawer light-dismisses via backdrop click and Escape when closedBy is undefined (Safari fallback)', async ({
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
    await page.getByRole('button', { name: 'Original text' }).click()
    const originalDialog = page.getByRole('dialog', { name: 'Original text' })
    await expect(originalDialog).toBeVisible()
    await originalDialog.locator('pre').click()
    await expect(originalDialog).toBeVisible()

    // Click backdrop outside the drawer box -> closes via fallback listener
    await page.mouse.click(40, 200)
    await expect(originalDialog).toBeHidden()

    // Re-open and confirm Escape closes it
    await page.getByRole('button', { name: 'Original text' }).click()
    await expect(originalDialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(originalDialog).toBeHidden()

    await assertStickyGatherAfterDialog(page)
  })

  test('legacy un-normalized recipe renders immediately with Format for cooking trigger', async ({
    page,
  }) => {
    await openLibrary(page)
    await page.getByRole('link', { name: /Sheet Pan Roasted Sausage & Peppers/i }).click()

    await expect(
      page.getByRole('heading', { name: 'Sheet Pan Roasted Sausage & Peppers', level: 1 }),
    ).toBeVisible()

    // Ingredients and steps are immediately readable without waiting for AI formatting
    const gatherSection = page.locator('#gather-section')
    const executeSection = page.getByRole('region', { name: 'Execute' })
    await expect(gatherSection).toContainText('1 lb')
    await expect(gatherSection).toContainText('italian sausage')
    await expect(gatherSection).toContainText('bell pepper')
    await expect(executeSection).toContainText('Preheat the oven to 425°F')
    await expect(executeSection).toContainText('roast 25 to 30 minutes until browned')

    // Explicit opt-in "Format for cooking" trigger is present and transitions status cleanly
    const formatButton = page.getByRole('button', { name: 'Format for cooking' })
    await expect(formatButton).toBeVisible()
    await formatButton.click()
    await expect(page.getByText('Formatting for cooking…')).toBeVisible()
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

    const jumpPill = page.getByRole('button', { name: /Ingredients/i })
    await expect(jumpPill).toBeHidden()

    // Ensure enough vertical scroll depth below Execute so Gather can scroll fully above the viewport
    const needsExtraScrollRoom = await page.evaluate(() => {
      const gather = document.getElementById('gather-section')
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
      const gather = document.getElementById('gather-section')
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
      page.locator('#gather-section').evaluate((el) => el.getBoundingClientRect().top)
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
    await page.getByRole('button', { name: 'Original text' }).click()
    const originalDialog = page.getByRole('dialog', { name: 'Original text' })
    await expect(originalDialog).toBeVisible()
    await assertDialogUnclipped()
  })
})
