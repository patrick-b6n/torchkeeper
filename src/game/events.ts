import { goblinById, type GoblinSlot, type TorchLayout, type TorchSpace } from '@/data'

import { activeTorchLayout, placeTorch, skullSpace } from './torch'
import type { DefeatCause, Game, GameAlert, GameAlertKind } from './types'

/** The numbered goblin spots on the mat, in the order they fill. */
const GOBLIN_SLOTS: readonly GoblinSlot[] = [1, 2, 3, 4]

/** The buttons that move the torch down one space and fire events (#10). */
export type TorchMove = 'endTurn' | 'explore' | 'torchDie'

export interface RuleOptions {
  /** Epoch milliseconds, used as `endedAt` when the move ends the game. */
  readonly now: number
  readonly layout?: TorchLayout
}

/**
 * Event spaces the torch hits when it moves **down** from `from` to `to`: every goblin,
 * enemy or skull space it lands on or passes, in order. The space it starts on never
 * fires. Moving up (or not at all) hits nothing.
 */
export function torchEvents(layout: TorchLayout, from: number, to: number): TorchSpace[] {
  if (to <= from) return []
  return layout.spaces.filter(
    (space) => space.index > from && space.index <= to && space.type !== 'blank',
  )
}

/** Queues an alert (shared by the torch events and the boss victory, #13). */
export function pushAlert(game: Game, kind: GameAlertKind, space: number): Game {
  const alert: GameAlert = { id: game.seq, kind, space }
  return { ...game, alerts: [...game.alerts, alert], seq: game.seq + 1 }
}

/** Ends the game in defeat and queues the alert that says so. */
function defeat(game: Game, cause: DefeatCause, space: number, now: number): Game {
  return pushAlert({ ...game, status: 'defeat', defeatCause: cause, endedAt: now }, 'defeat', space)
}

/** Goblins on the board plus Goblin Encounters still waiting in the queue. */
function goblinsNeeded(game: Game): number {
  return game.goblins.length + game.alerts.filter((a) => a.kind === 'goblin').length
}

/**
 * Moves the torch **down** `steps` spaces (clamped to the skull) and fires every event
 * space it lands on or passes, in order:
 * - goblin: a Goblin Encounter alert, or Defeat when no goblin is left to add;
 * - enemy: an Enemy Action alert;
 * - skull: Defeat.
 *
 * Nothing fires after a defeat. A game that is not being played is left alone.
 */
export function advanceTorch(game: Game, steps: number, options: RuleOptions): Game {
  if (game.status !== 'playing' || steps <= 0) return game
  const layout = options.layout ?? activeTorchLayout(game.act)
  const to = Math.min(skullSpace(layout), game.torch + steps)
  const events = torchEvents(layout, game.torch, to)
  let next = placeTorch(game, to, layout)

  for (const space of events) {
    if (space.type === 'skull') {
      next = defeat(next, 'torch', space.index, options.now)
    } else if (space.type === 'goblin' && goblinsNeeded(next) >= GOBLIN_SLOTS.length) {
      next = defeat(next, 'goblins', space.index, options.now)
    } else if (space.type !== 'blank') {
      next = pushAlert(next, space.type, space.index)
    }
    if (next.status !== 'playing') break
  }
  return next
}

/**
 * End turn, Explore or Torch die rolled: the torch moves down one space and fires events.
 * End turn also counts a turn. In Act 2 the torch die first shows the boss's torch-die
 * ability.
 */
export function moveTorch(game: Game, move: TorchMove, options: RuleOptions): Game {
  if (game.status !== 'playing') return game
  let next = game
  if (move === 'endTurn') {
    next = { ...next, stats: { ...next.stats, turns: next.stats.turns + 1 } }
  }
  if (move === 'torchDie' && next.act === 2 && next.boss) {
    next = pushAlert(next, 'torchDie', next.torch)
  }
  return advanceTorch(next, 1, options)
}

/** The lowest free goblin spot on the mat, or `null` when all 4 are taken. */
export function nextGoblin(game: Game): GoblinSlot | null {
  return GOBLIN_SLOTS.find((spot) => !game.goblins.some((g) => g.spot === spot)) ?? null
}

/**
 * "Goblin appears": the goblin the table drew from the stack (`goblinId`, any of the 4
 * types, duplicates allowed) takes the lowest free spot. When all 4 spots are taken, the
 * game is lost (cause: goblins). An unknown id changes nothing.
 */
export function addGoblin(game: Game, goblinId: string, options: RuleOptions): Game {
  if (game.status !== 'playing') return game
  const spot = nextGoblin(game)
  if (spot === null) return defeat(game, 'goblins', game.torch, options.now)
  if (!goblinById(goblinId)) return game
  return {
    ...game,
    goblins: [...game.goblins, { spot, goblinId }].toSorted((a, b) => a.spot - b.spot),
  }
}

/**
 * "Kill" on a goblin (#12): goblins have 1 Health, so one hit takes it off the table and
 * its spot is free again for the next goblin. The kill is counted for the stats. An empty
 * spot, or a game that is not being played, is left alone.
 */
export function killGoblin(game: Game, spot: GoblinSlot): Game {
  if (game.status !== 'playing' || !game.goblins.some((g) => g.spot === spot)) return game
  return {
    ...game,
    goblins: game.goblins.filter((g) => g.spot !== spot),
    stats: { ...game.stats, goblinsKilled: game.stats.goblinsKilled + 1 },
  }
}

/** Removes an alert from the queue. Use it with `applyQuietly`: acknowledging is not an undo step. */
export function dismissAlert(game: Game, id: number): Game {
  if (!game.alerts.some((a) => a.id === id)) return game
  return { ...game, alerts: game.alerts.filter((a) => a.id !== id) }
}

/** The Goblin Encounter's picker: adds the drawn goblin and closes the alert, as one step. */
export function resolveGoblinEncounter(
  game: Game,
  id: number,
  goblinId: string,
  options: RuleOptions,
): Game {
  if (!game.alerts.some((a) => a.id === id && a.kind === 'goblin')) return game
  if (!goblinById(goblinId)) return game
  return addGoblin(dismissAlert(game, id), goblinId, options)
}
