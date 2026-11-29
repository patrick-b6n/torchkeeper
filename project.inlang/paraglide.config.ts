import { defineConfig } from '@inlang/paraglide-js'

// Read by both the Vite plugin and `paraglide-js compile`, so dev, build, tests and the
// pre-typecheck compile all generate the same runtime.
export default defineConfig({
  outdir: './src/paraglide',
  // 1. a language the user picked (custom-saved, see src/i18n/locale.ts),
  // 2. the in-memory locale of this session (keeps a pick alive when storage is blocked),
  // 3. the browser language, 4. English.
  strategy: ['custom-saved', 'globalVariable', 'preferredLanguage', 'baseLocale'],
  emitTsDeclarations: true,
  emitReadme: false,
  emitPrettierIgnore: false,
})
