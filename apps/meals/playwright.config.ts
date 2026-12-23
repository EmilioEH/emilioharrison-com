import { defineConfig, devices } from '@playwright/test'

/**
 * Playwright E2E configuration for `@emilio/meals` (`/protected/meals`).
 *
 * Runs against a production build in `PUBLIC_TEST_MODE=true` served via
 * `vite preview` (which exercises the real SvelteKit SSR + client bundle with
 * the deterministic in-memory test household backend).
 */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'desktop-chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
      },
    },
    {
      name: 'mobile-webkit',
      use: {
        ...devices['iPhone 14'],
        viewport: { width: 390, height: 844 },
      },
    },
  ],
  timeout: 45 * 1000,
  globalTimeout: 5 * 60 * 1000,
  webServer: {
    command: 'npm run build:test && npm run preview:test',
    url: 'http://127.0.0.1:4173/protected/meals/',
    reuseExistingServer: false,
    timeout: 120 * 1000,
  },
})
