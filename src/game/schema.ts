import type { Game } from './types'

/**
 * Version of the saved `Game` shape. Bump it whenever `Game` changes in a way old saves
 * don't match, and teach `migrateGame` to upgrade the previous version.
 */
export const GAME_SCHEMA_VERSION = 1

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
  // Version 1 is the first schema; there is nothing older to upgrade yet. Future
  // versions add steps here, e.g. `if (version < 2) value = v1ToV2(value)`.
  if (version > GAME_SCHEMA_VERSION) return null
  return isGame(value) ? value : null
}
