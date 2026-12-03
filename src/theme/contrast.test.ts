import css from '../index.css?raw'

// Checks the theme's text/background pairs against WCAG AA, reading the hex tokens
// straight from index.css so the test can't drift from the real palette.
const tokens = new Map<string, string>()
for (const [, name, hex] of css.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})\s*;/gi)) {
  tokens.set(name!, hex!)
}

function color(name: string): string {
  if (name.startsWith('#')) return name
  const hex = tokens.get(name)
  if (!hex) throw new Error(`Unknown token --${name}`)
  return hex
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const c = Number.parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5)
}

function contrast(a: string, b: string): number {
  const la = luminance(color(a))
  const lb = luminance(color(b))
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

// [foreground, background]. Normal text needs 4.5:1.
const TEXT_PAIRS: [string, string][] = [
  ['parchment-100', 'stone-900'],
  ['stone-300', 'stone-900'],
  ['torch-300', 'stone-900'],
  ['parchment-100', 'stone-950'],
  ['ink', 'parchment-100'],
  ['ink-muted', 'parchment-100'],
  ['ember', 'torch-500'],
  ['ember', 'torch-300'],
  ['parchment-50', 'stone-700'],
  ['parchment-50', 'wood-700'],
  ['parchment-50', 'wood-500'],
  ['parchment-50', 'shadow-teal'],
  ['#ffffff', 'banner-red'],
  ['#ffffff', 'banner-ochre'],
  ['#ffffff', 'hero-purple'],
  ['#ffffff', 'hero-green'],
  ['#ffffff', 'hero-ochre'],
  ['#ffffff', 'hero-blue'],
  ['#ffffff', 'health'],
  ['#ffffff', 'health-dark'],
  ['#ffffff', 'focus-dark'],
  ['health-dark', 'parchment-100'],
  ['focus-dark', 'parchment-100'],
]

// Large text (counter values, 24px+ banners) and UI parts such as focus rings need 3:1.
const LARGE_PAIRS: [string, string][] = [
  ['torch-700', 'parchment-100'],
  // Button labels are 20px bold: large text. Checked against the lighter top of each face.
  ['#ffffff', 'torch-600'],
  ['#ffffff', 'health-light'],
  ['parchment-50', 'stone-600'],
  ['parchment-50', 'wood-600'],

  ['torch-300', 'stone-950'],
  // The focus ring is yellow with a dark halo; the halo carries it on parchment.
  ['stone-950', 'parchment-100'],
]

describe('theme contrast (WCAG AA)', () => {
  it.each(TEXT_PAIRS)('%s on %s is at least 4.5:1', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5)
  })

  it.each(LARGE_PAIRS)('%s on %s is at least 3:1', (fg, bg) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3)
  })
})
