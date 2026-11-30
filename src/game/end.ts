import type { RuleOptions } from './events'
import type { Game } from './types'

/** Won or lost. A finished game can still be undone back into play (#14). */
export function isGameOver(game: Game): boolean {
  return game.status === 'victory' || game.status === 'defeat'
}

/**
 * The manual "Dungeon exhausted" action (#14): every room is explored and no Lair Door was
 * found, so the heroes lose. Only in Act 1 while the game is running.
 *
 * Unlike the torch and goblin defeats it queues no alert: the action is confirmed in a
 * dialog and opens the end screen straight away.
 */
export function exhaustDungeon(game: Game, options: Pick<RuleOptions, 'now'>): Game {
  if (game.status !== 'playing' || game.act !== 1) return game
  return { ...game, status: 'defeat', defeatCause: 'exhausted', endedAt: options.now }
}
