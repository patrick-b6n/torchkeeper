import { BOSS_HEALTH_MAX, bossById, type Boss, type TorchLayout } from '@/data'

import { pushAlert, type RuleOptions } from './events'
import { isLairOpen } from './minions'
import { activeTorchLayout, placeTorch, startSpace } from './torch'
import type { BossState, Game } from './types'

/**
 * "Enter the Lair" (#13), as one undo step: the torch track switches to the Act 2 layout,
 * the torch goes to the start space for the hero count (no events fire), and the chosen
 * boss comes in with one health marker per hero on 8. Only possible in Act 1 while the game
 * is running and every Lair heart slot is filled.
 */
export function enterLair(
  game: Game,
  bossId: string,
  layout: TorchLayout = activeTorchLayout(2),
): Game {
  if (game.status !== 'playing' || game.act !== 1 || !isLairOpen(game)) return game
  const boss = bossById(bossId)
  if (!boss) throw new Error(`Unknown boss: ${bossId}`)
  const entered: Game = {
    ...game,
    act: 2,
    boss: {
      id: boss.id,
      markers: Array.from({ length: game.heroCount }, () => BOSS_HEALTH_MAX),
      coveredAltars: [],
      lastDamaged: null,
    },
  }
  return placeTorch(entered, startSpace(layout, game.heroCount), layout)
}

function bossData(boss: BossState): Boss {
  const data = bossById(boss.id)
  if (!data) throw new Error(`Unknown boss: ${boss.id}`)
  return data
}

/** An altar space blocks a marker until an altar marker covers it. */
export function isAltarCovered(boss: BossState, space: number): boolean {
  return boss.coveredAltars.includes(space)
}

/**
 * A marker can't move onto or past an uncovered altar space: with value `v` it is blocked
 * when the space `v − 1` is an altar and isn't covered.
 */
export function isMarkerBlocked(boss: BossState, index: number): boolean {
  const value = boss.markers[index]
  if (value === undefined || value <= 0) return false
  const below = value - 1
  return bossData(boss).altars.includes(below) && !isAltarCovered(boss, below)
}

/**
 * The marker the next −1 hits: the first one (in damage order) that has Health left and
 * isn't blocked by an altar. `null` when there is none (every marker is at 0 or blocked).
 */
export function nextBossMarker(boss: BossState): number | null {
  const index = boss.markers.findIndex((value, i) => value > 0 && !isMarkerBlocked(boss, i))
  return index === -1 ? null : index
}

/** Every marker with Health left is stuck behind an uncovered altar. */
export function isBossBlocked(boss: BossState): boolean {
  return boss.markers.some((value) => value > 0) && nextBossMarker(boss) === null
}

export function isBossDefeated(boss: BossState): boolean {
  return boss.markers.every((value) => value === 0)
}

/**
 * −1 on the boss (#13): damages the marker from `nextBossMarker`. When the last marker
 * reaches 0 the game is won and a victory alert is queued. Does nothing when no marker can
 * take damage, outside Act 2 or when the game is over.
 */
export function damageBoss(game: Game, options: RuleOptions): Game {
  const boss = game.boss
  if (game.status !== 'playing' || game.act !== 2 || !boss) return game
  const index = nextBossMarker(boss)
  if (index === null) return game
  const markers = boss.markers.map((value, i) => (i === index ? value - 1 : value))
  const next: Game = { ...game, boss: { ...boss, markers, lastDamaged: index } }
  if (!isBossDefeated(next.boss!)) return next
  return pushAlert({ ...next, status: 'victory', endedAt: options.now }, 'victory', next.torch)
}

/**
 * The marker the next +1 heals: the one damaged most recently. When that one is back on 8
 * (or none was damaged yet), the last marker in damage order that is below 8. `null` when
 * the boss is at full Health.
 */
export function healTarget(boss: BossState): number | null {
  const last = boss.lastDamaged
  if (last !== null && (boss.markers[last] ?? BOSS_HEALTH_MAX) < BOSS_HEALTH_MAX) return last
  const index = boss.markers.findLastIndex((value) => value < BOSS_HEALTH_MAX)
  return index === -1 ? null : index
}

/** +1 on the boss (#13): heals the marker from `healTarget`, up to 8. */
export function healBoss(game: Game): Game {
  const boss = game.boss
  if (game.status !== 'playing' || game.act !== 2 || !boss) return game
  const index = healTarget(boss)
  if (index === null) return game
  const markers = boss.markers.map((value, i) => (i === index ? value + 1 : value))
  return { ...game, boss: { ...boss, markers, lastDamaged: index } }
}

/**
 * The altar space "Place altar marker" covers: the one stopping a marker right now
 * (the highest, if several do), otherwise the highest uncovered altar a marker still has to
 * pass. `null` when no uncovered altar is left ahead of any marker.
 */
export function nextAltarToCover(boss: BossState): number | null {
  const blocking = boss.markers.flatMap((value, i) => (isMarkerBlocked(boss, i) ? [value - 1] : []))
  if (blocking.length > 0) return Math.max(...blocking)
  const ahead = bossData(boss).altars.filter(
    (space) => !isAltarCovered(boss, space) && boss.markers.some((value) => value > space),
  )
  return ahead.length > 0 ? Math.max(...ahead) : null
}

/**
 * An altar marker can only be taken off while no boss marker stands on or below its space;
 * otherwise the track would show a marker that has passed an uncovered altar.
 */
export function canUncoverAltar(boss: BossState, space: number): boolean {
  return boss.markers.every((value) => value > space)
}

/**
 * The toggle on an altar space (#13): "Altar marker placed". Covering it lets the markers
 * move onto and past it. Uncovering is refused while a marker stands on or below it.
 */
export function setAltarCovered(game: Game, space: number, covered: boolean): Game {
  const boss = game.boss
  if (game.status !== 'playing' || game.act !== 2 || !boss) return game
  if (!bossData(boss).altars.includes(space)) return game
  if (isAltarCovered(boss, space) === covered) return game
  if (!covered && !canUncoverAltar(boss, space)) return game
  const coveredAltars = covered
    ? [...boss.coveredAltars, space].toSorted((a, b) => a - b)
    : boss.coveredAltars.filter((s) => s !== space)
  return { ...game, boss: { ...boss, coveredAltars } }
}
