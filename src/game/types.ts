import type { Act, GoblinSlot, HeroCount, ItemType } from '@/data'

/**
 * The saved game model. Everything here is plain JSON: it is written to localStorage
 * after every change, and every undo step is a full copy of it.
 *
 * Ids point into `@/data` (heroes, minions, loot, spells, bosses). Never store a
 * localized name here; look it up when rendering.
 */

/** `setup` is reserved for a game that is being set up; `createGame` starts in `playing`. */
export type GameStatus = 'setup' | 'playing' | 'victory' | 'defeat'

/** Why a game was lost (#14): the torch reached the skull, a 5th goblin was needed, or the dungeon ran out. */
export type DefeatCause = 'torch' | 'goblins' | 'exhausted'

export type EquipmentSlotType = ItemType | 'spell'

/** A card in an equipment slot: a loot or spell card from `@/data`, or a free-text fallback (#9). */
export type EquippedItem =
  | { readonly kind: 'card'; readonly id: string }
  | { readonly kind: 'custom'; readonly name: string }

/**
 * Equipment slots per hero, sized by `EQUIPMENT_SLOTS` (2 hand, 1 garb, 2 trinket, 2 spell).
 * `null` is an empty slot.
 *
 * Hand slot `i` sits on the hero's mat entry `i`: loot in `hand[i]` covers that entry,
 * and discarding it uncovers the entry again. See `coveredMatEntries`.
 */
export type Equipment = Readonly<Record<EquipmentSlotType, readonly (EquippedItem | null)[]>>

export interface HeroStatsCounters {
  /** Health actually lost (clamped decreases only). */
  readonly damageTaken: number
  /** Focus actually lost or spent. */
  readonly focusSpent: number
  /** Times Health dropped to 0. */
  readonly knockouts: number
}

export interface HeroState {
  /** Seat at the table, 0-based, in setup order. Stable for the whole game. */
  readonly seat: number
  /** A base hero's id from `@/data`. */
  readonly heroId: string
  /** Optional, may be empty. */
  readonly playerName: string
  readonly health: number
  readonly maxHealth: number
  readonly focus: number
  readonly maxFocus: number
  readonly equipment: Equipment
  readonly stats: HeroStatsCounters
}

export interface CustomMinion {
  readonly name: string
  readonly health: number
  readonly defense: number
  readonly speed: number
}

export interface MinionState {
  /** Unique within the game (from `Game.seq`). */
  readonly uid: number
  /** A minion id from `@/data`, or `null` for a custom one. */
  readonly minionId: string | null
  readonly custom: CustomMinion | null
  readonly health: number
  readonly maxHealth: number
  /** Killed minions stay in the list so the board keeps its order; they are shown as defeated. */
  readonly killed: boolean
}

/**
 * A goblin on the table. The stack has 6 goblin cards of 4 types, so a type can be in play
 * twice. The number and colour come from the mat spot it took (the lowest free one when it
 * joined), the name, Defense and behaviour from the drawn type.
 */
export interface GoblinInPlay {
  /** Numbered goblin spot on the mat, 1–4. */
  readonly spot: GoblinSlot
  /** A goblin id from `@/data` (the drawn type). */
  readonly goblinId: string
}

export interface BossState {
  readonly id: string
  /** One health marker per hero, 0..BOSS_HEALTH_MAX, in damage order. */
  readonly markers: readonly number[]
  /** Altar spaces (track positions) that have an altar marker on them. */
  readonly coveredAltars: readonly number[]
  /** Index into `markers` of the marker damaged most recently, for +1 healing (#13). */
  readonly lastDamaged: number | null
}

/**
 * - `goblin`: Goblin Encounter space.
 * - `enemy`: Enemy Action space.
 * - `torchDie`: the boss's torch-die ability (Act 2, before the torch moves).
 * - `defeat`: the game was just lost; `Game.defeatCause` says why.
 * - `victory`: every boss marker reached 0 (#13).
 */
export type GameAlertKind = 'goblin' | 'enemy' | 'torchDie' | 'defeat' | 'victory'

/** An event card that must be dismissed (#10). Queued in the order the torch hit the spaces. */
export interface GameAlert {
  /** Unique within the game (from `Game.seq`). */
  readonly id: number
  readonly kind: GameAlertKind
  /** Torch space (play order index) that fired it, or where the torch stood. */
  readonly space: number
}

export interface GameStats {
  /** End turn presses (#10). */
  readonly turns: number
  readonly minionsKilled: number
  readonly goblinsKilled: number
  /** Fewest steps the torch ever had left to the skull, in either act. */
  readonly closestToSkull: number
}

export interface Game {
  readonly id: string
  /** Epoch milliseconds. */
  readonly startedAt: number
  readonly endedAt: number | null
  readonly status: GameStatus
  readonly defeatCause: DefeatCause | null
  readonly act: Act
  readonly heroCount: HeroCount
  readonly heroes: readonly HeroState[]
  /** Torch position as a play-order index into the act's layout (0 = top-left, last = skull). */
  readonly torch: number
  /** Goblins in play, one per numbered spot on the mat, ascending by spot. */
  readonly goblins: readonly GoblinInPlay[]
  /** Minions in order of appearance (left to right on the table). */
  readonly minions: readonly MinionState[]
  /** Filled Lair heart slots; there are `lairHeartSlots(heroCount)` of them. */
  readonly lairFilled: number
  /** Chosen on entering the Lair (#13); `null` in Act 1. */
  readonly boss: BossState | null
  /** Event alerts still waiting to be dismissed. */
  readonly alerts: readonly GameAlert[]
  readonly stats: GameStats
  /** Counter for `MinionState.uid` and `GameAlert.id`. */
  readonly seq: number
}

/** One seat chosen on the setup screen (#7). */
export interface SeatSetup {
  readonly heroId: string
  readonly playerName?: string
}

export interface GameSetup {
  readonly seats: readonly SeatSetup[]
}
