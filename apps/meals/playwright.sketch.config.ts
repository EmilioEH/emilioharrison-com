import { defineConfig, devices } from '@playwright/test'
export default defineConfig({ testDir: './tests/sketch', timeout: 60000, reporter: 'list', use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, actionTimeout: 6000 } })
