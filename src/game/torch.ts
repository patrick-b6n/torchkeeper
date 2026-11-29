import { TORCH_LAYOUTS, type Act, type HeroCount, type TorchLayout } from '@/data'

import type { Game } from './types'

/**
 * The layout a running game uses for an act. It is read on every torch move, so the
 * user's overrides from the layout editor (#16) can plug in here.
 */
export function activeTorchLayout(act: Act): TorchLayout {
  return TORCH_LAYOUTS[act]
}

/** Play-order index of the start space for a hero count (the top of the reachable track). */
export function startSpace(layout: TorchLayout, heroCount: HeroCount): number {
  const start = layout.spaces.find((space) => space.startFor.includes(heroCount))
  return start?.index ?? 0
}

/** Play-order index of the skull (the last space). */
export function skullSpace(layout: TorchLayout): number {
  const skull = layout.spaces.findLast((space) => space.type === 'skull')
  return skull?.index ?? layout.spaces.length - 1
}

export function stepsToSkull(layout: TorchLayout, torch: number): number {
  return Math.max(0, skullSpace(layout) - torch)
}

/** Moves the torch and updates the "closest to the skull" stat. Never fires events. */
export function placeTorch(game: Game, torch: number, layout: TorchLayout): Game {
  if (torch === game.torch) return game
  return {
    ...game,
    torch,
    stats: {
      ...game.stats,
      closestToSkull: Math.min(game.stats.closestToSkull, stepsToSkull(layout, torch)),
    },
  }
}

/**
 * Moves the torch back up the track by `steps` (e.g. +6 for a minion kill), clamped to
 * the start space for the hero count. Moving up never triggers anything.
 */
export function raiseTorch(
  game: Game,
  steps: number,
  layout: TorchLayout = activeTorchLayout(game.act),
): Game {
  const top = startSpace(layout, game.heroCount)
  return placeTorch(game, Math.max(top, game.torch - steps), layout)
}

/**
 * Manual fix (#10): +1 moves the torch up, −1 moves it down. Clamped to the start space
 * and the skull, and it **never** fires events.
 */
export function nudgeTorch(
  game: Game,
  delta: 1 | -1,
  layout: TorchLayout = activeTorchLayout(game.act),
): Game {
  const top = startSpace(layout, game.heroCount)
  const bottom = skullSpace(layout)
  const next = Math.min(bottom, Math.max(top, game.torch - delta))
  return placeTorch(game, next, layout)
}
