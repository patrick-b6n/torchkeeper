import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// `pnpm icons` renders the PWA icons next to public/app-icon.svg (#15). Commit the output.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0.3,
      resizeOptions: { background: '#1c1612' },
    },
    apple: { ...minimal2023Preset.apple, padding: 0.3, resizeOptions: { background: '#1c1612' } },
  },
  images: ['public/app-icon.svg'],
})
