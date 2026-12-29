import { defineConfig } from '@playwright/test'

// BASE_URL позволяет прогнать те же проверки на опубликованном сайте.
const remote = process.env.BASE_URL

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: remote ?? 'http://localhost:4173/',
    channel: 'chrome',
  },
  webServer: remote
    ? undefined
    : {
        command: 'npm run preview -- --port 4173 --strictPort',
        url: 'http://localhost:4173/',
        reuseExistingServer: !process.env.CI,
      },
})
