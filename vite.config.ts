/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'

import { paraglideVitePlugin } from '@inlang/paraglide-js'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    // GitHub Pages serves the app from /torchkeeper/; set VITE_BASE=/torchkeeper/ there.
    base: env.VITE_BASE || '/',
    plugins: [
      react(),
      tailwindcss(),
      // Options live in project.inlang/paraglide.config.ts (shared with `pnpm i18n`).
      paraglideVitePlugin({ project: './project.inlang', outdir: './src/paraglide' }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      css: true,
    },
  }
})
