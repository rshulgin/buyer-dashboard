import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // Относительные пути: одна сборка работает и на user.github.io/repo/, и на своём домене.
  base: './',
  plugins: [react()],
  test: { include: ['src/**/*.test.ts'] },
})
