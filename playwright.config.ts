import { defineConfig } from '@playwright/test'

// BASE_URL позволяет прогнать те же проверки на опубликованном сайте.
const remote = process.env.BASE_URL
const preview = 'npm run preview -- --port 4173 --strictPort'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  // Тест анимации зависит от скорости машины, и случайный сбой не должен сорвать публикацию.
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: remote ?? 'http://localhost:4173/',
    channel: 'chrome',
  },
  webServer: remote
    ? undefined
    : {
        // Собираем заново, чтобы не проверять старый dist. В CI сборка идёт отдельным шагом.
        command: process.env.CI ? preview : `npm run build && ${preview}`,
        url: 'http://localhost:4173/',
      },
})
