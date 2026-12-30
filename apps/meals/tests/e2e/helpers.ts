import { expect, test as base, type BrowserContext, type Page } from '@playwright/test'

/** A screen can look right while it is stuck redrawing itself, so any error on the page fails. */
export const test = base.extend<{ noPageErrors: void }>({
  noPageErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

export const MEALS_BASE = '/protected/meals'

/**
 * Seeds test-mode household authentication cookies (`site_user`, `site_username`)
 * matching `apps/meals/src/lib/server/session.ts` and `test-fixtures.ts`.
 */
export async function authenticateTestMember(context: BrowserContext): Promise<void> {
  await context.addCookies([
    {
      name: 'site_user',
      value: 'test-user',
      url: 'http://127.0.0.1:4173',
    },
    {
      name: 'site_username',
      value: encodeURIComponent('Emilio Test'),
      url: 'http://127.0.0.1:4173',
    },
  ])
}

/**
 * Opens `/protected/meals/` as the authenticated test household member and waits
 * for the seeded recipe library to finish hydrating.
 */
export async function openLibrary(page: Page): Promise<void> {
  await authenticateTestMember(page.context())
  await page.goto(`${MEALS_BASE}/`)
  await expect(page.getByRole('heading', { name: 'Recipes', level: 1 })).toBeVisible()
  await expect(
    page.getByRole('link', { name: /Skillet Lemon Herb Chicken Thighs/i }),
  ).toBeVisible()
}

/**
 * Clicks the visible primary navigation tab (`Recipes`, `Plan`, or `Shop`) in
 * either the desktop header nav or mobile bottom tab bar.
 */
export async function navigatePrimaryTab(
  page: Page,
  tab: 'Recipes' | 'Plan' | 'Shop',
): Promise<void> {
  const link = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', {
    name: tab,
    exact: true,
  })
  await link.click()
}
