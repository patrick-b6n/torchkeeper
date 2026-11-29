import available from 'virtual:art-manifest'

/**
 * Swappable art slots (#1, #17). Drop `public/art/<name>.webp` in and the slot shows it;
 * without the file the slot draws its CSS/SVG fallback.
 */
export type ArtSlotName =
  | 'background'
  | 'panel-frame'
  | `hero-${string}`
  | `minion-${string}`
  | `boss-${string}`
  | `goblin-${1 | 2 | 3 | 4}`

/**
 * The art files that exist, listed at build time (and live in dev) by the
 * `art-manifest` plugin in vite.config.ts. Knowing this up front means a missing
 * file never costs a 404 request or a console error.
 */
const AVAILABLE = new Set<string>(available)

export function hasArt(name: ArtSlotName): boolean {
  return AVAILABLE.has(name)
}

export function artUrl(name: ArtSlotName): string {
  return `${import.meta.env.BASE_URL}art/${name}.webp`
}
