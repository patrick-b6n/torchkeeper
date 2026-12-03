import { lairHeartSlots, MINION_KILL_TORCH, minionById, type TorchLayout } from '@/data'

import { activeTorchLayout, raiseTorch } from './torch'
import type { CustomMinion, Game, MinionState } from './types'
import { clamp } from './util'

/** Name length cap for a custom minion, so it still fits on a minion card. */
export const CUSTOM_MINION_NAME_MAX_LENGTH = 24

/** A custom minion needs a name and at least 1 Health; Defense and Speed may be 0. */
export function isValidCustomMinion(custom: CustomMinion): boolean {
  return (
    custom.name.trim().length > 0 &&
    Number.isInteger(custom.health) &&
    custom.health >= 1 &&
    Number.isInteger(custom.defense) &&
    custom.defense >= 0 &&
    Number.isInteger(custom.speed) &&
    custom.speed >= 0
  )
}

/**
 * "Minion appears" (#11): a base minion by id, or a custom one. It joins at the right end,
 * so `game.minions` stays in order of appearance. An invalid custom minion changes nothing.
 */
export function addMinion(
  game: Game,
  minion: { minionId: string } | { custom: CustomMinion },
): Game {
  let state: MinionState
  if ('custom' in minion) {
    if (!isValidCustomMinion(minion.custom)) return game
    const custom = {
      ...minion.custom,
      name: minion.custom.name.trim().slice(0, CUSTOM_MINION_NAME_MAX_LENGTH),
    }
    state = {
      uid: game.seq,
      minionId: null,
      custom,
      health: custom.health,
      maxHealth: custom.health,
      killed: false,
    }
  } else {
    const data = minionById(minion.minionId)
    if (!data) throw new Error(`Unknown minion: ${minion.minionId}`)
    state = {
      uid: game.seq,
      minionId: data.id,
      custom: null,
      health: data.health,
      maxHealth: data.health,
      killed: false,
    }
  }
  return { ...game, minions: [...game.minions, state], seq: game.seq + 1 }
}

/**
 * Killing a minion, with all its side effects in one step (#11): the minion is marked
 * killed, the torch moves +6 (clamped to the start space, no events), one Lair heart
 * slot is filled, and the kill is counted.
 */
function killMinion(game: Game, uid: number, layout: TorchLayout): Game {
  const minions = game.minions.map((m) => (m.uid === uid ? { ...m, health: 0, killed: true } : m))
  const raised = raiseTorch({ ...game, minions }, MINION_KILL_TORCH, layout)
  return {
    ...raised,
    lairFilled: Math.min(lairHeartSlots(game.heroCount), game.lairFilled + 1),
    stats: { ...raised.stats, minionsKilled: raised.stats.minionsKilled + 1 },
  }
}

/** ±1 Health on a minion, clamped to 0..max. Reaching 0 kills it (see `killMinion`). */
export function changeMinionHealth(
  game: Game,
  uid: number,
  delta: 1 | -1,
  layout: TorchLayout = activeTorchLayout(game.act),
): Game {
  const minion = game.minions.find((m) => m.uid === uid)
  if (!minion || minion.killed) return game
  const health = clamp(minion.health + delta, 0, minion.maxHealth)
  if (health === minion.health) return game
  if (health === 0) return killMinion(game, uid, layout)
  return { ...game, minions: game.minions.map((m) => (m.uid === uid ? { ...m, health } : m)) }
}

/**
 * Takes a defeated minion's card off the table (#11). Only killed minions can be removed:
 * the kill and its side effects stay, and `stats.minionsKilled` still counts it.
 */
export function removeMinion(game: Game, uid: number): Game {
  if (!game.minions.some((m) => m.uid === uid && m.killed)) return game
  return { ...game, minions: game.minions.filter((m) => m.uid !== uid) }
}

/** Minions still on the board, left to right. */
export function minionsInPlay(game: Game): MinionState[] {
  return game.minions.filter((m) => !m.killed)
}

/** Every Lair heart slot is filled, so the heroes may enter the Lair (#13). */
export function isLairOpen(game: Game): boolean {
  return game.lairFilled >= lairHeartSlots(game.heroCount)
}

/** The Lair can be entered right now: Act 1, the game is running and every heart slot is filled. */
export function canEnterLair(game: Game): boolean {
  return game.act === 1 && game.status === 'playing' && isLairOpen(game)
}
