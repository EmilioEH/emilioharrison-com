import base from './playwright.config'
export default { ...base, testDir: './tests/shots', retries: 0, workers: 2, reporter: 'list',
  projects: [{ name: 'shots', use: { browserName: 'chromium', deviceScaleFactor: 2, hasTouch: true } }] }
