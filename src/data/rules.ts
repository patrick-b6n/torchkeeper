import type { HeroCount, ItemType } from './types'

/** Games have 2–4 heroes. Solo play controls 2 heroes, so it counts as 2. */
export const HERO_COUNTS: readonly HeroCount[] = [2, 3, 4]
export const SOLO_HERO_COUNT: HeroCount = 2

/** Resting restores this much (printed on every hero mat). */
export const REST = { health: 3, focus: 5 } as const

/** Killing a minion moves the torch this many spaces back up the track. */
export const MINION_KILL_TORCH = 6

/** The Lair card has one heart slot per hero (its 2-slot row also covers solo play). */
export function lairHeartSlots(heroCount: HeroCount): number {
  return heroCount
}

/** Equipment slots per hero. */
export const EQUIPMENT_SLOTS: Readonly<Record<ItemType | 'spell', number>> = {
  hand: 2,
  garb: 1,
  trinket: 2,
  spell: 2,
}
