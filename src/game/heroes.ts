import { REST } from '@/data'

import type { Game, HeroState } from './types'
import { clamp } from './util'

export function updateHero(game: Game, seat: number, fn: (hero: HeroState) => HeroState): Game {
  const hero = game.heroes.find((h) => h.seat === seat)
  if (!hero) return game
  const next = fn(hero)
  if (next === hero) return game
  return { ...game, heroes: game.heroes.map((h) => (h.seat === seat ? next : h)) }
}

function withHealth(hero: HeroState, health: number): HeroState {
  const next = clamp(health, 0, hero.maxHealth)
  if (next === hero.health) return hero
  const lost = Math.max(0, hero.health - next)
  return {
    ...hero,
    health: next,
    stats: {
      ...hero.stats,
      damageTaken: hero.stats.damageTaken + lost,
      knockouts: hero.stats.knockouts + (hero.health > 0 && next === 0 ? 1 : 0),
    },
  }
}

function withFocus(hero: HeroState, focus: number): HeroState {
  const next = clamp(focus, 0, hero.maxFocus)
  if (next === hero.focus) return hero
  return {
    ...hero,
    focus: next,
    stats: { ...hero.stats, focusSpent: hero.stats.focusSpent + Math.max(0, hero.focus - next) },
  }
}

/** ±1 Health, clamped to 0..max. Counts damage taken and knock-outs. */
export function changeHeroHealth(game: Game, seat: number, delta: 1 | -1): Game {
  return updateHero(game, seat, (hero) => withHealth(hero, hero.health + delta))
}

/** ±1 Focus, clamped to 0..max. Counts Focus spent. */
export function changeHeroFocus(game: Game, seat: number, delta: 1 | -1): Game {
  return updateHero(game, seat, (hero) => withFocus(hero, hero.focus + delta))
}

/** Rest: +3 Health and +5 Focus, capped at the maximums. One action, so one undo step. */
export function restHero(game: Game, seat: number): Game {
  return updateHero(game, seat, (hero) =>
    withFocus(withHealth(hero, hero.health + REST.health), hero.focus + REST.focus),
  )
}

/** Rest would change something: Health or Focus is below its maximum. */
export function canRest(hero: HeroState): boolean {
  return hero.health < hero.maxHealth || hero.focus < hero.maxFocus
}

/** A hero at 0 Health is Unconscious until healed. */
export function isUnconscious(hero: HeroState): boolean {
  return hero.health === 0
}

/** Mat entries (0 or 1) hidden under Hand loot. Hand slot `i` covers mat entry `i`. */
export function coveredMatEntries(hero: HeroState): number[] {
  return hero.equipment.hand.flatMap((item, i) => (item ? [i] : []))
}
