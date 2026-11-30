import { BOSS_HEALTH_MAX, HERO_COUNTS, TORCH_LAYOUTS, type HeroCount } from '@/data'

import {
  canUncoverAltar,
  createGame,
  damageBoss,
  enterLair,
  healBoss,
  healTarget,
  isBossBlocked,
  isMarkerBlocked,
  moveTorch,
  nextBossMarker,
  setAltarCovered,
  startSpace,
  type BossState,
  type Game,
} from '.'

const NOW = { now: 5000 }
const HEROES = ['sir-lanon', 'wyn', 'ethairna', 'uliessa']

function act1(count: HeroCount = 2, patch: Partial<Game> = {}): Game {
  const seats = HEROES.slice(0, count).map((heroId) => ({ heroId }))
  return { ...createGame({ seats }, { id: 'g', now: 0 }), ...patch }
}

/** A game in Act 2 against `bossId`, with the boss state patched. */
function act2(bossId: string, count: HeroCount = 2, boss: Partial<BossState> = {}): Game {
  const entered = enterLair(act1(count, { lairFilled: count }), bossId)
  return { ...entered, boss: { ...entered.boss!, ...boss } }
}

/** Presses −1 `times` times. */
function hit(game: Game, times = 1): Game {
  let next = game
  for (let i = 0; i < times; i++) next = damageBoss(next, NOW)
  return next
}

describe('enterLair', () => {
  it.each(HERO_COUNTS)(
    'with %i heroes: Act 2, torch on its start space, a marker per hero on 8',
    (count) => {
      const before = act1(count, { lairFilled: count, torch: 15, alerts: [] })
      const after = enterLair(before, 'hydra')
      expect(after.act).toBe(2)
      expect(after.torch).toBe(startSpace(TORCH_LAYOUTS[2], count))
      expect(after.alerts).toEqual([])
      expect(after.boss).toEqual({
        id: 'hydra',
        markers: Array.from({ length: count }, () => BOSS_HEALTH_MAX),
        coveredAltars: [],
        lastDamaged: null,
      })
    },
  )

  it('needs every Lair slot filled, Act 1 and a running game', () => {
    const closed = act1(3, { lairFilled: 2 })
    expect(enterLair(closed, 'dragon')).toBe(closed)
    const lost = act1(2, { lairFilled: 2, status: 'defeat' })
    expect(enterLair(lost, 'dragon')).toBe(lost)
    const inside = act2('dragon')
    expect(enterLair(inside, 'hydra')).toBe(inside)
  })

  it('rejects an unknown boss', () => {
    expect(() => enterLair(act1(2, { lairFilled: 2 }), 'nope')).toThrow('Unknown boss: nope')
  })

  it('then the torch die shows the boss ability', () => {
    const game = moveTorch(act2('dragon'), 'torchDie', NOW)
    expect(game.alerts.map((a) => a.kind)).toContain('torchDie')
  })
})

describe('damageBoss', () => {
  it('damages the first marker until it is blocked, then moves on to the next', () => {
    // Dragon: altar on 3. Marker 1 goes 8 → 4 and stops; then marker 2 takes the hits.
    let game = hit(act2('dragon', 3), 4)
    expect(game.boss!.markers).toEqual([4, 8, 8])
    expect(game.boss!.lastDamaged).toBe(0)
    expect(isMarkerBlocked(game.boss!, 0)).toBe(true)
    game = hit(game)
    expect(game.boss!.markers).toEqual([4, 7, 8])
    expect(game.boss!.lastDamaged).toBe(1)
  })

  it('stops at an uncovered altar: −1 does nothing once every marker is blocked', () => {
    const game = hit(act2('dragon', 2), 8)
    expect(game.boss!.markers).toEqual([4, 4])
    expect(isBossBlocked(game.boss!)).toBe(true)
    expect(nextBossMarker(game.boss!)).toBeNull()
    expect(damageBoss(game, NOW)).toBe(game)
  })

  it('covering the altar unblocks it, and the first marker takes damage again', () => {
    const blocked = hit(act2('dragon', 2), 8)
    const covered = setAltarCovered(blocked, 3, true)
    expect(covered.boss!.coveredAltars).toEqual([3])
    expect(isBossBlocked(covered.boss!)).toBe(false)
    const game = hit(covered)
    expect(game.boss!.markers).toEqual([3, 4])
    expect(hit(game, 3).boss!.markers).toEqual([0, 4])
    // Marker 1 is spent, so the next hit goes to marker 2.
    expect(hit(game, 4).boss!.markers).toEqual([0, 3])
  })

  it('wins the game when every marker reaches 0', () => {
    let game = setAltarCovered(act2('dragon', 2), 3, true)
    game = hit(game, 15)
    expect(game.status).toBe('playing')
    expect(game.boss!.markers).toEqual([0, 1])
    game = hit(game)
    expect(game.boss!.markers).toEqual([0, 0])
    expect(game.status).toBe('victory')
    expect(game.endedAt).toBe(5000)
    expect(game.alerts.at(-1)?.kind).toBe('victory')
    // Nothing moves after the victory.
    expect(damageBoss(game, NOW)).toBe(game)
    expect(healBoss(game)).toBe(game)
  })

  it("handles the Hydra's three altars (2, 4 and 6)", () => {
    let game = hit(act2('hydra', 2), 4)
    expect(game.boss!.markers).toEqual([7, 7])
    expect(isBossBlocked(game.boss!)).toBe(true)

    game = hit(setAltarCovered(game, 6, true), 4)
    expect(game.boss!.markers).toEqual([5, 5])
    expect(isBossBlocked(game.boss!)).toBe(true)

    game = hit(setAltarCovered(game, 4, true), 4)
    expect(game.boss!.markers).toEqual([3, 3])
    expect(isBossBlocked(game.boss!)).toBe(true)

    game = hit(setAltarCovered(game, 2, true), 5)
    expect(game.boss!.markers).toEqual([0, 1])
    game = hit(game)
    expect(game.status).toBe('victory')
  })

  it('does nothing in Act 1', () => {
    const game = act1()
    expect(damageBoss(game, NOW)).toBe(game)
  })
})

describe('healBoss', () => {
  it('heals the marker damaged most recently, up to 8', () => {
    let game = hit(act2('dragon', 3), 5)
    expect(game.boss!.markers).toEqual([4, 7, 8])
    game = healBoss(game)
    expect(game.boss!.markers).toEqual([4, 8, 8])
    expect(game.boss!.lastDamaged).toBe(1)
    // Marker 2 is full again: the last marker below 8 heals next.
    expect(healTarget(game.boss!)).toBe(0)
    game = healBoss(game)
    expect(game.boss!.markers).toEqual([5, 8, 8])
  })

  it('does nothing at full Health', () => {
    const game = act2('dragon')
    expect(healTarget(game.boss!)).toBeNull()
    expect(healBoss(game)).toBe(game)
  })

  it('heals past a covered altar', () => {
    let game = hit(setAltarCovered(act2('dragon', 2), 3, true), 6)
    expect(game.boss!.markers).toEqual([2, 8])
    game = healBoss(healBoss(game))
    expect(game.boss!.markers).toEqual([4, 8])
  })
})

describe('setAltarCovered', () => {
  it('only toggles the boss altar spaces', () => {
    const game = act2('dragon')
    expect(setAltarCovered(game, 4, true)).toBe(game)
    expect(setAltarCovered(game, 3, false)).toBe(game)
    const covered = setAltarCovered(game, 3, true)
    expect(setAltarCovered(covered, 3, true)).toBe(covered)
    expect(setAltarCovered(covered, 3, false).boss!.coveredAltars).toEqual([])
  })

  it('keeps the altar marker while a boss marker stands on or below it', () => {
    const game = hit(setAltarCovered(act2('dragon', 2), 3, true), 5)
    expect(game.boss!.markers).toEqual([3, 8])
    expect(canUncoverAltar(game.boss!, 3)).toBe(false)
    expect(setAltarCovered(game, 3, false)).toBe(game)
    const healed = healBoss(game)
    expect(canUncoverAltar(healed.boss!, 3)).toBe(true)
    expect(setAltarCovered(healed, 3, false).boss!.coveredAltars).toEqual([])
  })
})
