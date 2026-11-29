import type { Effect, GameName } from './types'

/** A German name read off the owner's own German cards. */
export function verified(en: string, de: string): GameName {
  return { en, de, deVerified: true }
}

/** A German name that is a best guess until the owner confirms it. */
export function guess(en: string, de: string): GameName {
  return { en, de, deVerified: false }
}

/** A one-line effect summary in our own words. */
export function effect(en: string, de: string): Effect {
  return { en, de }
}
