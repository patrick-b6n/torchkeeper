import { heroById, lairHeartSlots, MINION_KILL_TORCH, minionById, TORCH_LAYOUTS } from '@/data'

import {
  addMinion,
  canRest,
  changeHeroFocus,
  changeHeroHealth,
  changeMinionHealth,
  coveredMatEntries,
  createGame,
  GAME_SCHEMA_VERSION,
  isGame,
  isLairOpen,
  isUnconscious,
  migrateGame,
  isValidCustomMinion,
  minionsInPlay,
  nudgeTorch,
  removeMinion,
  startSpace,
  activeTorchLayout,
  raiseTorch,
  restHero,
  skullSpace,
  stepsToSkull,
  type Game,
  type GameSetup,
} from '.'

const OPTS = { id: 'g1', now: 1000 }
const TWO: GameSetup = { seats: [{ heroId: 'sir-lanon', playerName: ' Ann ' }, { heroId: 'wyn' }] }
const FOUR: GameSetup = {
  seats: [
    { heroId: 'sir-lanon' },
    { heroId: 'wyn' },
    { heroId: 'ethairna' },
    { heroId: 'uliessa' },
  ],
}

function repeat(game: Game, times: number, fn: (g: Game) => Game): Game {
  let g = game
  for (let i = 0; i < times; i++) g = fn(g)
  return g
}

describe('createGame', () => {
  it('starts Act 1 with full heroes, the torch on the start space and nothing in play', () => {
    const game = createGame(TWO, OPTS)
    const lanon = heroById('sir-lanon')!
    expect(game).toMatchObject({
      id: 'g1',
      startedAt: 1000,
      endedAt: null,
      status: 'playing',
      defeatCause: null,
      act: 1,
      heroCount: 2,
      torch: 7,
      goblins: [],
      minions: [],
      lairFilled: 0,
      boss: null,
      alerts: [],
      stats: { turns: 0, minionsKilled: 0, goblinsKilled: 0, closestToSkull: 13 },
    })
    expect(game.heroes[0]).toMatchObject({
      seat: 0,
      heroId: 'sir-lanon',
      playerName: 'Ann',
      health: lanon.stats.health,
      maxHealth: lanon.stats.health,
      focus: lanon.stats.focus,
      maxFocus: lanon.stats.focus,
    })
    expect(game.heroes[1]!.playerName).toBe('')
  })

  it('uses the start space for every hero count', () => {
    expect(createGame(FOUR, OPTS).torch).toBe(0)
    expect(createGame({ seats: FOUR.seats.slice(0, 3) }, OPTS).torch).toBe(4)
  })

  it('gives each hero empty equipment slots, so both mat entries show in the Hand slots', () => {
    const hero = createGame(TWO, OPTS).heroes[0]!
    expect(hero.equipment).toEqual({
      hand: [null, null],
      garb: [null],
      trinket: [null, null],
      spell: [null, null],
    })
    expect(coveredMatEntries(hero)).toEqual([])
  })

  it('rejects bad hero counts, duplicates and unknown heroes', () => {
    expect(() => createGame({ seats: [{ heroId: 'wyn' }] }, OPTS)).toThrow('2–4 heroes')
    expect(() => createGame({ seats: [{ heroId: 'wyn' }, { heroId: 'wyn' }] }, OPTS)).toThrow(
      'only be picked once',
    )
    expect(() => createGame({ seats: [{ heroId: 'wyn' }, { heroId: 'nobody' }] }, OPTS)).toThrow(
      'Unknown hero',
    )
  })
})

describe('hero Health and Focus', () => {
  const game = createGame(TWO, OPTS)

  it('clamps Health at max and at 0 and returns the same game for a no-op', () => {
    expect(changeHeroHealth(game, 0, 1)).toBe(game)
    const down = repeat(game, 20, (g) => changeHeroHealth(g, 0, -1))
    expect(down.heroes[0]!.health).toBe(0)
    expect(changeHeroHealth(down, 0, -1)).toBe(down)
  })

  it('counts damage taken and knock-outs, and +1 wakes an unconscious hero', () => {
    const max = game.heroes[0]!.maxHealth
    const out = repeat(game, max, (g) => changeHeroHealth(g, 0, -1))
    expect(isUnconscious(out.heroes[0]!)).toBe(true)
    expect(out.heroes[0]!.stats).toMatchObject({ damageTaken: max, knockouts: 1 })
    const back = changeHeroHealth(out, 0, 1)
    expect(isUnconscious(back.heroes[0]!)).toBe(false)
    const outAgain = changeHeroHealth(back, 0, -1)
    expect(outAgain.heroes[0]!.stats).toMatchObject({ damageTaken: max + 1, knockouts: 2 })
    // The other hero is untouched.
    expect(outAgain.heroes[1]).toBe(game.heroes[1])
  })

  it('clamps Focus and counts Focus spent', () => {
    expect(changeHeroFocus(game, 1, 1)).toBe(game)
    const spent = repeat(game, 30, (g) => changeHeroFocus(g, 1, -1))
    expect(spent.heroes[1]!.focus).toBe(0)
    expect(spent.heroes[1]!.stats.focusSpent).toBe(game.heroes[1]!.maxFocus)
  })

  it('ignores unknown seats', () => {
    expect(changeHeroHealth(game, 9, -1)).toBe(game)
  })

  it('Rest adds +3 Health and +5 Focus, capped at the maximums', () => {
    const tired = repeat(
      repeat(game, 5, (g) => changeHeroHealth(g, 0, -1)),
      2,
      (g) => changeHeroFocus(g, 0, -1),
    )
    const rested = restHero(tired, 0)
    const hero = rested.heroes[0]!
    expect(hero.health).toBe(hero.maxHealth - 2)
    expect(hero.focus).toBe(hero.maxFocus)
    // Resting is healing, not damage.
    expect(hero.stats).toEqual(tired.heroes[0]!.stats)
    expect(restHero(game, 0)).toBe(game)
  })

  it('Rest is only offered when Health or Focus is below its maximum', () => {
    expect(canRest(game.heroes[0]!)).toBe(false)
    expect(canRest(changeHeroHealth(game, 0, -1).heroes[0]!)).toBe(true)
    expect(canRest(changeHeroFocus(game, 0, -1).heroes[0]!)).toBe(true)
  })

  it('Rest wakes an unconscious hero', () => {
    const out = repeat(game, 20, (g) => changeHeroHealth(g, 0, -1))
    const rested = restHero(out, 0).heroes[0]!
    expect(rested.health).toBe(3)
    expect(isUnconscious(rested)).toBe(false)
  })
})

describe('torch', () => {
  const layout = TORCH_LAYOUTS[1]

  it('knows the skull and the steps left', () => {
    expect(skullSpace(layout)).toBe(20)
    expect(stepsToSkull(layout, 7)).toBe(13)
    expect(stepsToSkull(layout, 25)).toBe(0)
  })

  it('manual fix moves one space, clamped to the start space and the skull', () => {
    const game = createGame(TWO, OPTS)
    expect(nudgeTorch(game, 1)).toBe(game)
    const down = nudgeTorch(game, -1)
    expect(down.torch).toBe(8)
    expect(down.stats.closestToSkull).toBe(12)
    const back = nudgeTorch(down, 1)
    expect(back.torch).toBe(7)
    expect(back.stats.closestToSkull).toBe(12)
    const bottom = repeat(game, 30, (g) => nudgeTorch(g, -1))
    expect(bottom.torch).toBe(20)
    expect(bottom.status).toBe('playing')
  })

  it('raising is clamped to the start space for the hero count', () => {
    const game = { ...createGame(FOUR, OPTS), torch: 3 }
    expect(raiseTorch(game, 6).torch).toBe(0)
    expect(raiseTorch({ ...game, torch: 15 }, 6).torch).toBe(9)
  })
})

describe('minions', () => {
  const base = { ...createGame(TWO, OPTS), torch: 16 }
  const serpent = minionById('dire-serpent')!

  it('appear left to right with their printed Health', () => {
    const game = addMinion(addMinion(base, { minionId: serpent.id }), {
      custom: { name: 'Rat', health: 2, defense: 1, speed: 1 },
    })
    expect(game.minions.map((m) => [m.uid, m.minionId, m.health])).toEqual([
      [0, serpent.id, serpent.health],
      [1, null, 2],
    ])
    expect(game.seq).toBe(2)
  })

  it('clamp Health at the maximum', () => {
    const game = addMinion(base, { minionId: serpent.id })
    expect(changeMinionHealth(game, 0, 1)).toBe(game)
    expect(changeMinionHealth(game, 0, -1).minions[0]!.health).toBe(serpent.health - 1)
  })

  it('killing one moves the torch +6, fills a Lair slot and counts the kill, all at once', () => {
    let game = addMinion(base, { custom: { name: 'Rat', health: 2, defense: 1, speed: 1 } })
    game = changeMinionHealth(game, 0, -1)
    expect(game.torch).toBe(16)
    const killed = changeMinionHealth(game, 0, -1)
    expect(killed.minions[0]).toMatchObject({ health: 0, killed: true })
    expect(killed.torch).toBe(16 - MINION_KILL_TORCH)
    expect(killed.lairFilled).toBe(1)
    expect(killed.stats.minionsKilled).toBe(1)
    expect(killed.alerts).toEqual([])
    expect(minionsInPlay(killed)).toEqual([])
    // A killed minion can't be changed any more.
    expect(changeMinionHealth(killed, 0, 1)).toBe(killed)
  })

  it('the +6 is clamped to the start space and the Lair slots stop at the hero count', () => {
    let game = { ...base, torch: 9 }
    for (let uid = 0; uid < 3; uid++) {
      game = addMinion(game, { custom: { name: `M${uid}`, health: 1, defense: 1, speed: 1 } })
      game = changeMinionHealth(game, uid, -1)
    }
    expect(game.torch).toBe(7)
    expect(game.lairFilled).toBe(2)
    expect(isLairOpen(game)).toBe(true)
    expect(game.stats.minionsKilled).toBe(3)
  })
})

describe('minion kills (#11)', () => {
  const rat = { name: 'Rat', health: 1, defense: 1, speed: 1 }
  const setups: [number, GameSetup][] = [
    [2, TWO],
    [3, { seats: FOUR.seats.slice(0, 3) }],
    [4, FOUR],
  ]

  it.each(setups)('fill every Lair slot with %i heroes, then stop', (heroes, setup) => {
    let game = { ...createGame(setup, OPTS), torch: 20 }
    for (let uid = 0; uid < heroes + 1; uid++) {
      expect(isLairOpen(game)).toBe(uid >= heroes)
      game = changeMinionHealth(addMinion(game, { custom: rat }), uid, -1)
    }
    expect(lairHeartSlots(game.heroCount)).toBe(heroes)
    expect(game.lairFilled).toBe(heroes)
    expect(game.stats.minionsKilled).toBe(heroes + 1)
    expect(isLairOpen(game)).toBe(true)
  })

  it.each(setups)('a kill near the start space stops there (%i heroes)', (_, setup) => {
    const start = startSpace(activeTorchLayout(1), createGame(setup, OPTS).heroCount)
    let game = { ...createGame(setup, OPTS), torch: start + 2 }
    game = changeMinionHealth(addMinion(game, { custom: rat }), 0, -1)
    expect(game.torch).toBe(start)
    expect(game.lairFilled).toBe(1)
    // Already on the start space: the kill still fills a slot and counts.
    game = changeMinionHealth(addMinion(game, { custom: rat }), 1, -1)
    expect(game.torch).toBe(start)
    expect(game.lairFilled).toBe(2)
  })

  it('moving the torch back fires no events, even across event spaces', () => {
    let game = { ...createGame(FOUR, OPTS), torch: 18 }
    game = changeMinionHealth(addMinion(game, { custom: rat }), 0, -1)
    expect(game.torch).toBe(12)
    expect(game.alerts).toEqual([])
    expect(game.status).toBe('playing')
  })

  it('keeps the order of appearance with defeated minions in place', () => {
    let game = createGame(TWO, OPTS)
    for (const id of ['ogre', 'ooze', 'troll']) game = addMinion(game, { minionId: id })
    game = changeMinionHealth(
      { ...game, minions: game.minions.map((m) => ({ ...m, health: 1 })) },
      1,
      -1,
    )
    expect(game.minions.map((m) => [m.minionId, m.killed])).toEqual([
      ['ogre', false],
      ['ooze', true],
      ['troll', false],
    ])
    expect(minionsInPlay(game).map((m) => m.minionId)).toEqual(['ogre', 'troll'])
  })

  it('removes only defeated minions and keeps the kill counted', () => {
    let game = addMinion(addMinion(createGame(TWO, OPTS), { custom: rat }), { minionId: 'ogre' })
    expect(removeMinion(game, 1)).toBe(game)
    expect(removeMinion(game, 99)).toBe(game)
    game = changeMinionHealth(game, 0, -1)
    const removed = removeMinion(game, 0)
    expect(removed.minions.map((m) => m.uid)).toEqual([1])
    expect(removed.stats.minionsKilled).toBe(1)
    expect(removed.lairFilled).toBe(1)
  })

  it('checks and trims custom minions', () => {
    const base = createGame(TWO, OPTS)
    expect(isValidCustomMinion(rat)).toBe(true)
    expect(isValidCustomMinion({ ...rat, name: '  ' })).toBe(false)
    expect(isValidCustomMinion({ ...rat, health: 0 })).toBe(false)
    expect(isValidCustomMinion({ ...rat, defense: 0, speed: 0 })).toBe(true)
    expect(addMinion(base, { custom: { ...rat, name: '' } })).toBe(base)
    const long = addMinion(base, { custom: { ...rat, name: `  ${'x'.repeat(30)} ` } })
    expect(long.minions[0]!.custom!.name).toBe('x'.repeat(24))
  })

  it('throws for an unknown minion id', () => {
    expect(() => addMinion(createGame(TWO, OPTS), { minionId: 'nope' })).toThrow(
      'Unknown minion: nope',
    )
  })
})

describe('schema', () => {
  const game = createGame(TWO, OPTS)

  it('accepts the current version and rejects broken or newer saves', () => {
    expect(isGame(game)).toBe(true)
    expect(isGame(JSON.parse(JSON.stringify(game)))).toBe(true)
    expect(migrateGame(game, GAME_SCHEMA_VERSION)).toBe(game)
    expect(migrateGame({ id: 1 }, GAME_SCHEMA_VERSION)).toBeNull()
    expect(migrateGame(null, GAME_SCHEMA_VERSION)).toBeNull()
    expect(migrateGame(game, GAME_SCHEMA_VERSION + 1)).toBeNull()
  })

  it('a version 2 save keeps its goblins: spot n becomes the type that used to own it', () => {
    const v2 = { ...game, goblins: [1, 3] }
    expect(migrateGame(v2, 2)?.goblins).toEqual([
      { spot: 1, goblinId: 'boomy' },
      { spot: 3, goblinId: 'shooty' },
    ])
  })

  it('a version 3 save loses its custom loot; the cards stay', () => {
    const [first, ...rest] = game.heroes
    const v3 = {
      ...game,
      heroes: [
        {
          ...first,
          equipment: {
            ...first!.equipment,
            hand: [
              { kind: 'custom', name: 'Promo Blade' },
              { kind: 'card', id: 'crossbow' },
            ],
          },
        },
        ...rest,
      ],
    }
    expect(migrateGame(v3, 3)?.heroes[0]?.equipment.hand).toEqual([
      null,
      { kind: 'card', id: 'crossbow' },
    ])
  })
})
