import { defineConfig, devices } from '@playwright/test'

// BASE_URL позволяет прогнать те же проверки на опубликованном сайте.
const remote = process.env.BASE_URL
const preview = 'npm run preview -- --port 4173 --strictPort'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: remote ?? 'http://localhost:4173/',
  },
  projects: [
    { name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } },
    { name: 'safari', use: { ...devices['Desktop Safari'] } },
    { name: 'iphone', use: { ...devices['iPhone 15'] } },
  ],
  webServer: remote
    ? undefined
    : {
        // Собираем заново, чтобы не проверять старый dist. В CI сборка идёт отдельным шагом.
        command: process.env.CI ? preview : `npm run build && ${preview}`,
        url: 'http://localhost:4173/',
      },
})
