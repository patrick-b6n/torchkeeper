/// <reference types="vitest/config" />
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { paraglideVitePlugin } from '@inlang/paraglide-js'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const ART_DIR = fileURLToPath(new URL('./public/art', import.meta.url))
const ART_MODULE = 'virtual:art-manifest'
const RESOLVED_ART_MODULE = '\0' + ART_MODULE

/**
 * Lists the `.webp` files in public/art/ as `virtual:art-manifest`, so `ArtSlot` knows
 * which art exists without requesting missing files. Dev reloads when art is added or removed.
 */
function artManifest(): Plugin {
  return {
    name: 'torchkeeper-art-manifest',
    resolveId(id) {
      return id === ART_MODULE ? RESOLVED_ART_MODULE : undefined
    },
    load(id) {
      if (id !== RESOLVED_ART_MODULE) return undefined
      const names = existsSync(ART_DIR)
        ? readdirSync(ART_DIR)
            .filter((f) => f.endsWith('.webp'))
            .map((f) => f.slice(0, -'.webp'.length))
            .toSorted()
        : []
      return `export default ${JSON.stringify(names)}`
    },
    configureServer(server) {
      const onChange = (file: string) => {
        if (!file.replaceAll('\\', '/').includes('/public/art/')) return
        const mod = server.moduleGraph.getModuleById(RESOLVED_ART_MODULE)
        if (mod) server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      }
      server.watcher.add(ART_DIR)
      server.watcher.on('add', onChange)
      server.watcher.on('unlink', onChange)
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    // GitHub Pages serves the app from /torchkeeper/; set VITE_BASE=/torchkeeper/ there.
    base: env.VITE_BASE || '/',
    plugins: [
      react(),
      tailwindcss(),
      artManifest(),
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
