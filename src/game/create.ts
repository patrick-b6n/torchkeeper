import { EQUIPMENT_SLOTS, heroById, HERO_COUNTS, type HeroCount } from '@/data'

import { activeTorchLayout, startSpace, stepsToSkull } from './torch'
import type { Equipment, Game, GameSetup, HeroState, SeatSetup } from './types'

function emptyEquipment(): Equipment {
  return {
    hand: Array.from({ length: EQUIPMENT_SLOTS.hand }, () => null),
    garb: Array.from({ length: EQUIPMENT_SLOTS.garb }, () => null),
    trinket: Array.from({ length: EQUIPMENT_SLOTS.trinket }, () => null),
    spell: Array.from({ length: EQUIPMENT_SLOTS.spell }, () => null),
  }
}

function heroState(seat: SeatSetup, index: number): HeroState {
  const base = {
    seat: index,
    playerName: seat.playerName?.trim() ?? '',
    equipment: emptyEquipment(),
    stats: { damageTaken: 0, focusSpent: 0, knockouts: 0 },
  }
  if ('custom' in seat) {
    return {
      ...base,
      heroId: null,
      custom: seat.custom,
      health: seat.custom.maxHealth,
      maxHealth: seat.custom.maxHealth,
      focus: seat.custom.maxFocus,
      maxFocus: seat.custom.maxFocus,
    }
  }
  const hero = heroById(seat.heroId)
  if (!hero) throw new Error(`Unknown hero: ${seat.heroId}`)
  return {
    ...base,
    heroId: hero.id,
    custom: null,
    health: hero.stats.health,
    maxHealth: hero.stats.health,
    focus: hero.stats.focus,
    maxFocus: hero.stats.focus,
  }
}

function isHeroCount(n: number): n is HeroCount {
  return (HERO_COUNTS as readonly number[]).includes(n)
}

/**
 * A fresh game in Act 1 (#7): heroes at full Health and Focus, both Hand slots showing the
 * mat entries, the torch on the start space (which triggers nothing), empty Lair slots,
 * no goblins, minions or boss.
 */
export function createGame(setup: GameSetup, options: { id: string; now: number }): Game {
  const count = setup.seats.length
  if (!isHeroCount(count)) throw new Error(`A game needs 2–4 heroes, got ${count}`)
  const baseIds = setup.seats.flatMap((seat) => ('heroId' in seat ? [seat.heroId] : []))
  if (new Set(baseIds).size !== baseIds.length) throw new Error('A hero can only be picked once')

  const layout = activeTorchLayout(1)
  const torch = startSpace(layout, count)
  return {
    id: options.id,
    startedAt: options.now,
    endedAt: null,
    status: 'playing',
    defeatCause: null,
    act: 1,
    heroCount: count,
    heroes: setup.seats.map(heroState),
    torch,
    goblins: [],
    minions: [],
    lairFilled: 0,
    boss: null,
    alerts: [],
    stats: {
      turns: 0,
      minionsKilled: 0,
      goblinsKilled: 0,
      closestToSkull: stepsToSkull(layout, torch),
    },
    seq: 0,
  }
}
