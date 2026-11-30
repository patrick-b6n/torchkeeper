import { HERO_COUNTS, TORCH_LAYOUTS, type HeroCount } from '@/data'

import {
  addGoblin,
  advanceTorch,
  createGame,
  dismissAlert,
  killGoblin,
  moveTorch,
  nextGoblin,
  nudgeTorch,
  raiseTorch,
  resolveGoblinEncounter,
  startSpace,
  torchEvents,
  type Game,
  type GameSetup,
} from '.'

const NOW = { now: 5000 }
const HEROES = ['sir-lanon', 'wyn', 'ethairna', 'uliessa']

function setup(count: HeroCount): GameSetup {
  return { seats: HEROES.slice(0, count).map((heroId) => ({ heroId })) }
}

function game(count: HeroCount = 4, patch: Partial<Game> = {}): Game {
  return { ...createGame(setup(count), { id: 'g', now: 0 }), ...patch }
}

const kinds = (g: Game) => g.alerts.map((a) => [a.kind, a.space])

// Act 1 in play order: 0-3 blank, 4 goblin, 5 enemy, 6 blank, 7 goblin,
// 8 enemy, 9 goblin, 10 enemy, 11 blank, 12 goblin, 13 enemy,
// 14 blank, 15 goblin, 16 enemy, 17 blank, 18 goblin, 19 enemy, 20 skull.

describe('torchEvents', () => {
  const layout = TORCH_LAYOUTS[1]

  it('lists every event space landed on or passed, in order, but not the one it starts on', () => {
    expect(torchEvents(layout, 4, 9).map((s) => [s.index, s.type])).toEqual([
      [5, 'enemy'],
      [7, 'goblin'],
      [8, 'enemy'],
      [9, 'goblin'],
    ])
    expect(torchEvents(layout, 0, 3)).toEqual([])
  })

  it('never fires when moving up or standing still', () => {
    expect(torchEvents(layout, 9, 4)).toEqual([])
    expect(torchEvents(layout, 9, 9)).toEqual([])
  })
})

describe('advanceTorch', () => {
  it('fires every event space it passes, in order, in one move', () => {
    const moved = advanceTorch(game(3), 5, NOW)
    expect(moved.torch).toBe(9)
    expect(kinds(moved)).toEqual([
      ['enemy', 5],
      ['goblin', 7],
      ['enemy', 8],
      ['goblin', 9],
    ])
    expect(moved.alerts.map((a) => a.id)).toEqual([0, 1, 2, 3])
    expect(moved.seq).toBe(4)
    expect(moved.stats.closestToSkull).toBe(11)
  })

  it('a blank space changes only the torch', () => {
    const moved = advanceTorch(game(4), 1, NOW)
    expect(moved.torch).toBe(1)
    expect(moved.alerts).toEqual([])
  })

  it('reaching the skull is a defeat and ends the game', () => {
    const moved = advanceTorch(game(2, { torch: 19 }), 1, NOW)
    expect(moved).toMatchObject({
      torch: 20,
      status: 'defeat',
      defeatCause: 'torch',
      endedAt: 5000,
    })
    expect(kinds(moved)).toEqual([['defeat', 20]])
    expect(moved.stats.closestToSkull).toBe(0)
  })

  it('stops at the skull and queues the events before it', () => {
    const moved = advanceTorch(game(2, { torch: 17 }), 10, NOW)
    expect(moved.torch).toBe(20)
    expect(kinds(moved)).toEqual([
      ['goblin', 18],
      ['enemy', 19],
      ['defeat', 20],
    ])
  })

  it('a Goblin Encounter with all 4 goblins in play is a defeat', () => {
    const full = game(2, { torch: 3, goblins: [1, 2, 3, 4] })
    const moved = advanceTorch(full, 1, NOW)
    expect(moved).toMatchObject({ status: 'defeat', defeatCause: 'goblins' })
    expect(kinds(moved)).toEqual([['defeat', 4]])
  })

  it('counts Goblin Encounters still queued from the same move', () => {
    // 3 goblins in play; the first encounter needs the 4th, the second has none left.
    const moved = advanceTorch(game(3, { goblins: [1, 2, 3] }), 5, NOW)
    expect(kinds(moved)).toEqual([
      ['enemy', 5],
      ['goblin', 7],
      ['enemy', 8],
      ['defeat', 9],
    ])
    expect(moved.defeatCause).toBe('goblins')
  })

  it('does nothing once the game is over', () => {
    const over = game(2, { status: 'defeat', defeatCause: 'torch' })
    expect(advanceTorch(over, 1, NOW)).toBe(over)
    expect(moveTorch(over, 'endTurn', NOW)).toBe(over)
  })

  it('uses the Act 2 layout in Act 2', () => {
    const moved = advanceTorch(game(4, { act: 2 }), 3, NOW)
    expect(kinds(moved)).toEqual([
      ['enemy', 2],
      ['goblin', 3],
    ])
  })
})

describe('moving up and clamping', () => {
  it('moving up never fires anything', () => {
    const g = game(4, { torch: 12 })
    const up = raiseTorch(g, 6)
    expect(up.torch).toBe(6)
    expect(up.alerts).toEqual([])
  })

  it.each(HERO_COUNTS)('is clamped to the start space for %i heroes in both acts', (count) => {
    for (const act of [1, 2] as const) {
      const top = startSpace(TORCH_LAYOUTS[act], count)
      const g = game(count, { act, torch: top + 2 })
      expect(raiseTorch(g, 6).torch).toBe(top)
      expect(nudgeTorch(nudgeTorch(nudgeTorch(g, 1), 1), 1).torch).toBe(top)
    }
  })

  it('manual fix down never fires anything, even onto an event space or the skull', () => {
    const g = game(2, { torch: 18 })
    const down = nudgeTorch(nudgeTorch(g, -1), -1)
    expect(down.torch).toBe(20)
    expect(down.alerts).toEqual([])
    expect(down.status).toBe('playing')
  })
})

describe('start positions', () => {
  it.each([
    [4, 0],
    [3, 4],
    [2, 7],
  ] as const)('%i heroes start on space %i and that space never fires', (count, start) => {
    const g = game(count)
    expect(g.torch).toBe(start)
    const moved = advanceTorch(g, 1, NOW)
    expect(moved.torch).toBe(start + 1)
    expect(moved.alerts.every((a) => a.space > start)).toBe(true)
  })

  it.each([4, 3, 2] as const)(
    'from the %i-hero start it takes the right steps to the skull',
    (count) => {
      let g = game(count)
      const start = g.torch
      let moves = 0
      while (g.status === 'playing') {
        g = { ...advanceTorch(g, 1, NOW), alerts: [], goblins: [] }
        moves++
      }
      expect(moves).toBe(20 - start)
      expect(g.defeatCause).toBe('torch')
    },
  )
})

describe('moveTorch', () => {
  it('End turn moves down one space and counts a turn', () => {
    const moved = moveTorch(game(3), 'endTurn', NOW)
    expect(moved.torch).toBe(5)
    expect(moved.stats.turns).toBe(1)
    expect(kinds(moved)).toEqual([['enemy', 5]])
  })

  it('Explore and Torch die move down without counting a turn', () => {
    for (const move of ['explore', 'torchDie'] as const) {
      const moved = moveTorch(game(4), move, NOW)
      expect(moved.torch).toBe(1)
      expect(moved.stats.turns).toBe(0)
    }
  })

  it('in Act 2 the torch die first shows the boss torch-die ability', () => {
    const boss = { id: 'dragon', markers: [8, 8], coveredAltars: [], lastDamaged: null }
    const moved = moveTorch(game(4, { act: 2, torch: 1, boss }), 'torchDie', NOW)
    expect(kinds(moved)).toEqual([
      ['torchDie', 1],
      ['enemy', 2],
    ])
    // Act 1 has no boss ability.
    expect(kinds(moveTorch(game(4), 'torchDie', NOW))).toEqual([])
  })
})

describe('goblins and alerts', () => {
  it('Add goblin brings in the lowest free number', () => {
    let g = game(2)
    expect(nextGoblin(g)).toBe(1)
    g = addGoblin(addGoblin(g, NOW), NOW)
    expect(g.goblins).toEqual([1, 2])
    g = addGoblin({ ...g, goblins: [1, 3] }, NOW)
    expect(g.goblins).toEqual([1, 2, 3])
  })

  it('adding a 5th goblin is a defeat', () => {
    const lost = addGoblin(game(2, { goblins: [1, 2, 3, 4] }), NOW)
    expect(lost).toMatchObject({ status: 'defeat', defeatCause: 'goblins', endedAt: 5000 })
    expect(kinds(lost)).toEqual([['defeat', 7]])
  })

  it('adds 1, 2, 3, 4 in order and refills a freed number first', () => {
    let g = game(3)
    for (const slot of [1, 2, 3, 4] as const) {
      g = addGoblin(g, NOW)
      expect(g.goblins.at(-1)).toBe(slot)
    }
    g = killGoblin(killGoblin(g, 3), 1)
    expect(g.goblins).toEqual([2, 4])
    expect(g.stats.goblinsKilled).toBe(2)
    g = addGoblin(g, NOW)
    expect(g.goblins).toEqual([1, 2, 4])
    g = addGoblin(g, NOW)
    expect(g.goblins).toEqual([1, 2, 3, 4])
    expect(g.status).toBe('playing')
  })

  it('a 5th goblin after kills and refills is still a defeat, and changes no goblins', () => {
    let g = game(4)
    for (let i = 0; i < 4; i++) g = addGoblin(g, NOW)
    g = addGoblin(killGoblin(g, 2), NOW)
    expect(g.goblins).toEqual([1, 2, 3, 4])
    const lost = addGoblin(g, NOW)
    expect(lost).toMatchObject({ status: 'defeat', defeatCause: 'goblins' })
    expect(lost.goblins).toEqual([1, 2, 3, 4])
    // After a defeat nothing more happens.
    expect(addGoblin(lost, NOW)).toBe(lost)
    expect(killGoblin(lost, 1)).toBe(lost)
  })

  it('killing a goblin returns it to the pool and counts the kill', () => {
    const g = game(2, { goblins: [1, 3] })
    const killed = killGoblin(g, 3)
    expect(killed.goblins).toEqual([1])
    expect(killed.stats.goblinsKilled).toBe(1)
    expect(nextGoblin(killed)).toBe(2)
    // A goblin that is not in play: nothing happens.
    expect(killGoblin(g, 2)).toBe(g)
  })

  it('resolving a Goblin Encounter adds the goblin and closes the alert at once', () => {
    const moved = advanceTorch(game(2), 2, NOW) // 8 enemy, 9 goblin
    const goblin = moved.alerts.find((a) => a.kind === 'goblin')!
    const resolved = resolveGoblinEncounter(moved, goblin.id, NOW)
    expect(resolved.goblins).toEqual([1])
    expect(kinds(resolved)).toEqual([['enemy', 8]])
    // Not a goblin alert, or an unknown one: nothing happens.
    expect(resolveGoblinEncounter(moved, moved.alerts[0]!.id, NOW)).toBe(moved)
    expect(resolveGoblinEncounter(moved, 99, NOW)).toBe(moved)
  })

  it('dismissing removes one alert and is a no-op for unknown ids', () => {
    const moved = advanceTorch(game(2), 2, NOW)
    expect(kinds(dismissAlert(moved, moved.alerts[0]!.id))).toEqual([['goblin', 9]])
    expect(dismissAlert(moved, 42)).toBe(moved)
  })
})
