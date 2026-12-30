import { defineConfig, devices } from '@playwright/test'
// Temporary, scratch branch only: pictures of the older app, nothing in apps/recipes is changed.
export default defineConfig({
  testDir: './tests/chef', workers: 1, retries: 0, timeout: 60000, reporter: 'list',
  use: { ...devices['iPhone 14'], baseURL: 'http://127.0.0.1:8788', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' },
  webServer: { command: 'cd ../recipes && npm run build:test && npm run preview:wrangler', url: 'http://127.0.0.1:8788/protected/recipes/login', timeout: 180000 },
})
