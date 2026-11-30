/// <reference types="vitest/config" />
import { existsSync, readdirSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

import { paraglideVitePlugin } from '@inlang/paraglide-js'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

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
  // GitHub Pages serves the app from /torchkeeper/; set VITE_BASE=/torchkeeper/ there.
  const base = env.VITE_BASE || '/'

  return {
    base,
    plugins: [
      react(),
      tailwindcss(),
      artManifest(),
      // Options live in project.inlang/paraglide.config.ts (shared with `pnpm i18n`).
      paraglideVitePlugin({ project: './project.inlang', outdir: './src/paraglide' }),
      // Installable, offline-first PWA (#15). Scope and start URL follow `base`, so the app
      // also works under /torchkeeper/ on GitHub Pages. The service worker only runs in
      // production builds (`pnpm build` + `pnpm preview`).
      VitePWA({
        registerType: 'prompt',
        injectRegister: false,
        includeAssets: ['favicon.svg', 'favicon.ico', 'apple-touch-icon-180x180.png'],
        manifest: {
          id: base,
          name: 'Torchkeeper',
          short_name: 'Torchkeeper',
          description: 'Fan-made companion app for Tiny Epic Dungeons',
          display: 'standalone',
          orientation: 'any',
          // From the theme (src/index.css): the header (stone-950) and the page (stone-900).
          theme_color: '#120e0b',
          background_color: '#1c1612',
          categories: ['games', 'utilities'],
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'maskable-icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Everything the app needs, so it works fully offline after the first visit.
          // Fonts: browsers that run the service worker all read woff2, so skip the woff copies.
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webp,woff2}'],
          // Art for the image slots (public/art/*.webp) may be large.
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
          cleanupOutdatedCaches: true,
        },
      }),
    ],
    build: {
      rolldownOptions: {
        output: {
          // Libraries change less often than the app: a separate chunk stays cached across
          // app updates. Screens are split by lazy imports in App.tsx.
          codeSplitting: {
            groups: [
              { name: 'react', test: /node_modules[/\\](react|react-dom|scheduler)[/\\]/ },
              { name: 'vendor', test: /node_modules[/\\]/ },
            ],
          },
        },
      },
    },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    test: {
      environment: 'jsdom',
      globals: true,
      setupFiles: ['./src/test/setup.ts'],
      // The PWA plugin's virtual module only exists in dev and build; tests get a stand-in.
      alias: {
        'virtual:pwa-register/react': fileURLToPath(
          new URL('./src/test/pwa-register-stub.ts', import.meta.url),
        ),
      },
      include: ['src/**/*.{test,spec}.{ts,tsx}'],
      css: true,
    },
  }
})
