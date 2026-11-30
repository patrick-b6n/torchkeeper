import {
  EQUIPMENT_SLOTS,
  LEGENDARY_SETS,
  LOOT,
  lootById,
  spellById,
  type Effect,
  type LegendarySet,
} from '@/data'

import { updateHero } from './heroes'
import type { EquipmentSlotType, EquippedItem, Game, HeroState } from './types'

/** Longest free-text name for a custom item. */
export const CUSTOM_ITEM_MAX_LENGTH = 40

/** The slot order on screen and in announcements. */
export const EQUIPMENT_SLOT_TYPES: readonly EquipmentSlotType[] = [
  'hand',
  'garb',
  'trinket',
  'spell',
]

/** Where a card sits: a hero's seat, slot type and slot index. */
export interface CardLocation {
  readonly seat: number
  readonly slot: EquipmentSlotType
  readonly index: number
}

/** The slot type a card from `@/data` belongs in, or `null` for an unknown id. */
export function cardSlotType(id: string): EquipmentSlotType | null {
  const loot = lootById(id)
  if (loot) return loot.type
  return spellById(id) ? 'spell' : null
}

/**
 * Where a loot or spell card is equipped, or `null` when it is free. Each card exists
 * only once, so at most one hero can hold it.
 */
export function findCard(game: Game, id: string): CardLocation | null {
  for (const hero of game.heroes) {
    for (const slot of EQUIPMENT_SLOT_TYPES) {
      const index = hero.equipment[slot].findIndex(
        (item) => item?.kind === 'card' && item.id === id,
      )
      if (index >= 0) return { seat: hero.seat, slot, index }
    }
  }
  return null
}

function sameItem(a: EquippedItem | null, b: EquippedItem): boolean {
  if (!a) return false
  if (a.kind === 'card') return b.kind === 'card' && a.id === b.id
  return b.kind === 'custom' && a.name === b.name
}

function setSlot(
  hero: HeroState,
  slot: EquipmentSlotType,
  index: number,
  item: EquippedItem | null,
): HeroState {
  const items = hero.equipment[slot].map((current, i) => (i === index ? item : current))
  return { ...hero, equipment: { ...hero.equipment, [slot]: items } }
}

/**
 * Puts a card (or a custom item) into a hero's slot. Whatever was in the slot is discarded
 * in the same step. In a Hand slot the item covers the mat entry with the same index.
 *
 * Nothing changes (same object) when the slot doesn't exist, the card belongs in another
 * slot type, another slot (of any hero) already holds the card, the custom name is empty,
 * or the slot already holds exactly this item.
 */
export function equipItem(
  game: Game,
  seat: number,
  slot: EquipmentSlotType,
  index: number,
  item: EquippedItem,
): Game {
  if (index < 0 || index >= EQUIPMENT_SLOTS[slot]) return game
  let next: EquippedItem = item
  if (item.kind === 'card') {
    if (cardSlotType(item.id) !== slot) return game
    const holder = findCard(game, item.id)
    if (holder && !(holder.seat === seat && holder.slot === slot && holder.index === index)) {
      return game
    }
  } else {
    const name = item.name.trim().slice(0, CUSTOM_ITEM_MAX_LENGTH)
    if (!name) return game
    next = { kind: 'custom', name }
  }
  return updateHero(game, seat, (hero) => {
    const current = hero.equipment[slot][index]
    if (current === undefined || sameItem(current, next)) return hero
    return setSlot(hero, slot, index, next)
  })
}

/** Empties a slot. Discarding is free; in a Hand slot the mat entry is uncovered again. */
export function discardItem(
  game: Game,
  seat: number,
  slot: EquipmentSlotType,
  index: number,
): Game {
  return updateHero(game, seat, (hero) =>
    hero.equipment[slot][index] ? setSlot(hero, slot, index, null) : hero,
  )
}

/**
 * Swaps the two Hand slots, so Hand loot covers the other mat entry (and an item in the
 * other hand, if any, moves across). No-op when both hands are empty.
 */
export function swapHands(game: Game, seat: number): Game {
  return updateHero(game, seat, (hero) => {
    const [a = null, b = null] = hero.equipment.hand
    if (!a && !b) return hero
    return { ...hero, equipment: { ...hero.equipment, hand: [b, a] } }
  })
}

/** A legendary set a hero has at least one piece of, with the bonus that applies now. */
export interface LegendarySetProgress {
  readonly set: LegendarySet
  /** Pieces equipped, 1..4. */
  readonly count: number
  /** Pieces in the set (4 in the base game). */
  readonly total: number
  /** The bonus for `count` pieces; `null` below 2. A reminder only: no stat changes. */
  readonly bonus: Effect | null
}

function setBonus(set: LegendarySet, count: number): Effect | null {
  if (count >= 4) return set.bonus[4]
  if (count === 3) return set.bonus[3]
  return count === 2 ? set.bonus[2] : null
}

/** Legendary sets the hero has pieces of, in the order of `LEGENDARY_SETS`. */
export function legendarySets(hero: HeroState): LegendarySetProgress[] {
  const counts = new Map<string, number>()
  for (const slot of EQUIPMENT_SLOT_TYPES) {
    for (const item of hero.equipment[slot]) {
      if (item?.kind !== 'card') continue
      const set = lootById(item.id)?.legendarySet
      if (set) counts.set(set, (counts.get(set) ?? 0) + 1)
    }
  }
  return LEGENDARY_SETS.flatMap((set) => {
    const count = counts.get(set.id) ?? 0
    if (count === 0) return []
    const total = LOOT.filter((loot) => loot.legendarySet === set.id).length
    return [{ set, count, total, bonus: setBonus(set, count) }]
  })
}

/** Equipped items, counting every filled slot. */
export function equippedCount(hero: HeroState): number {
  return EQUIPMENT_SLOT_TYPES.reduce(
    (sum, slot) => sum + hero.equipment[slot].filter(Boolean).length,
    0,
  )
}
