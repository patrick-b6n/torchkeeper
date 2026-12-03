import { goblinBySlot } from '@/data'

import type { Game } from './types'

/**
 * Version of the saved `Game` shape. Bump it whenever `Game` changes in a way old saves
 * don't match, and teach `migrateGame` to upgrade the previous version.
 */
export const GAME_SCHEMA_VERSION = 5

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null

/** A cheap structural check, so a broken or foreign save is dropped instead of crashing the app. */
export function isGame(value: unknown): value is Game {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.startedAt === 'number' &&
    (value.act === 1 || value.act === 2) &&
    typeof value.torch === 'number' &&
    typeof value.lairFilled === 'number' &&
    typeof value.seq === 'number' &&
    Array.isArray(value.heroes) &&
    Array.isArray(value.minions) &&
    Array.isArray(value.goblins) &&
    Array.isArray(value.alerts) &&
    isObject(value.stats)
  )
}

/**
 * Upgrades a saved game (or an undo snapshot of one) from `version` to the current
 * schema. Returns `null` when it can't, and the save is then discarded.
 */
export function migrateGame(value: unknown, version: number): Game | null {
  if (version > GAME_SCHEMA_VERSION) return null
  if (version < 2) value = v1ToV2(value)
  if (version < 3) value = v2ToV3(value)
  if (version < 4) value = v3ToV4(value)
  if (version < 5) value = v4ToV5(value)
  return isGame(value) ? value : null
}

/**
 * Version 5 dropped custom minions (#23): every minion is one from `@/data`. A custom minion
 * in a saved game is taken off the table; its kill, torch move and Lair slot stay. The
 * others lose the unused `custom` field.
 */
function v4ToV5(value: unknown): unknown {
  if (!isObject(value) || !Array.isArray(value.minions)) return value
  const minions: unknown[] = value.minions
  return {
    ...value,
    minions: minions.flatMap((minion) => {
      if (!isObject(minion) || typeof minion.minionId !== 'string') return []
      const { custom: _custom, ...rest } = minion
      return [rest]
    }),
  }
}

/**
 * Version 4 dropped custom (free-text) loot: every equipped item is a card from `@/data`.
 * A custom item in a saved game is discarded, so its slot is empty again.
 */
function v3ToV4(value: unknown): unknown {
  if (!isObject(value) || !Array.isArray(value.heroes)) return value
  const heroes: unknown[] = value.heroes
  return {
    ...value,
    heroes: heroes.map((h) => {
      if (!isObject(h) || !isObject(h.equipment)) return h
      const equipment = Object.fromEntries(
        Object.entries(h.equipment).map(([slot, items]) => [
          slot,
          Array.isArray(items)
            ? items.map((item: unknown) => (isObject(item) && item.kind === 'card' ? item : null))
            : items,
        ]),
      )
      return { ...h, equipment }
    }),
  }
}

/**
 * Version 3 keeps the drawn goblin type per mat spot (the stack has duplicates). A version 2
 * save stored only the spot numbers, each tied to one type, so spot n becomes that type.
 */
function v2ToV3(value: unknown): unknown {
  if (!isObject(value) || !Array.isArray(value.goblins)) return value
  const goblins: unknown[] = value.goblins
  return {
    ...value,
    goblins: goblins.flatMap((slot) =>
      slot === 1 || slot === 2 || slot === 3 || slot === 4
        ? [{ spot: slot, goblinId: goblinBySlot(slot).id }]
        : [],
    ),
  }
}

/**
 * Version 2 dropped custom heroes: every hero is a base hero. A saved game with a custom
 * hero can't be continued and is discarded; the others lose the unused `custom` field.
 */
function v1ToV2(value: unknown): unknown {
  if (!isObject(value) || !Array.isArray(value.heroes)) return null
  const heroes: unknown[] = value.heroes
  if (!heroes.every((h) => isObject(h) && typeof h.heroId === 'string')) return null
  return {
    ...value,
    heroes: heroes.map((h) => {
      if (!isObject(h)) return h
      const { custom: _custom, ...rest } = h
      return rest
    }),
  }
}
