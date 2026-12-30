import { defineConfig, devices } from '@playwright/test'
export default defineConfig({
  testDir: './tests/shots', workers: 2, retries: 0, timeout: 180000, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173' },
  projects: [
    { name: 'phone', use: { ...devices['iPhone 14'], browserName: 'chromium', channel: 'chrome', viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 } },
    { name: 'tablet', use: { ...devices['iPad Pro 11 landscape'], browserName: 'chromium', channel: 'chrome', viewport: { width: 1180, height: 820 }, deviceScaleFactor: 1 } },
  ],
  webServer: { command: 'npm run build:test && npm run preview:test', url: 'http://127.0.0.1:4173/protected/meals/', timeout: 180000 },
})
