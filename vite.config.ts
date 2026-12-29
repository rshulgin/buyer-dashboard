import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Относительные пути: одна сборка работает и на user.github.io/repo/, и на своём домене.
  base: './',
  plugins: [react()],
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      // Сами тесты и их заготовки в подсчёт не входят.
      exclude: ['src/**/*.test.{ts,tsx}', 'src/domain/testing.ts'],
      reporter: ['text'],
      thresholds: { statements: 90, branches: 90, functions: 90, lines: 90 },
    },
  },
})
