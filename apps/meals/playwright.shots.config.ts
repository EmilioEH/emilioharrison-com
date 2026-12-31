import base from './playwright.config'
export default { ...base, testDir: './tests/shots', retries: 0, workers: 2, reporter: 'list', webServer: { ...(base.webServer as object), command: 'PUBLIC_MADE_UP=true npm run build:test && npm run preview:test' } as typeof base.webServer,
  projects: [{ name: 'shots', use: { browserName: 'chromium', deviceScaleFactor: 2, hasTouch: true } }] }
