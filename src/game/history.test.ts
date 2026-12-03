import {
  changeHeroFocus,
  changeHeroHealth,
  createGame,
  damageBoss,
  enterLair,
  exhaustDungeon,
  historyTotals,
  isFinishedGame,
  isGameOver,
  moveTorch,
  playTime,
  summarizeGame,
  type FinishedGame,
  type FinishedHero,
  type Game,
} from '.'

const NOW = { now: 5000 }

function newGame(
  seats: Parameters<typeof createGame>[0]['seats'] = [
    { heroId: 'sir-lanon', playerName: 'Ann' },
    { heroId: 'wyn' },
  ],
): Game {
  return createGame({ seats }, { id: 'g1', now: 1000 })
}

/** Ends the game at the skull through the real torch rule. */
function loseToTorch(game: Game): Game {
  let g = game
  while (g.status === 'playing') {
    // Skip the alerts; only the torch matters here.
    g = { ...moveTorch(g, 'endTurn', NOW), alerts: [] }
  }
  return g
}

function hero(heroId: string | null, customName: string | null = null): FinishedHero {
  return { heroId, customName, playerName: '', damageTaken: 0, focusSpent: 0, knockouts: 0 }
}

function entry(patch: Partial<FinishedGame>): FinishedGame {
  return {
    id: 'x',
    startedAt: 0,
    endedAt: 60_000,
    result: 'defeat',
    cause: 'torch',
    act: 1,
    heroCount: 2,
    bossId: null,
    heroes: [hero('sir-lanon'), hero('wyn')],
    turns: 0,
    minionsKilled: 0,
    goblinsKilled: 0,
    closestToSkull: 0,
    ...patch,
  }
}

describe('exhaustDungeon', () => {
  it('ends a running Act 1 game in defeat without an alert', () => {
    const lost = exhaustDungeon(newGame(), NOW)
    expect(lost).toMatchObject({ status: 'defeat', defeatCause: 'exhausted', endedAt: 5000 })
    expect(lost.alerts).toEqual([])
    expect(isGameOver(lost)).toBe(true)
  })

  it('does nothing in Act 2 or after the game ended', () => {
    const act2 = enterLair({ ...newGame(), lairFilled: 2 }, 'dragon')
    expect(exhaustDungeon(act2, NOW)).toBe(act2)
    const over = exhaustDungeon(newGame(), NOW)
    expect(exhaustDungeon(over, { now: 9000 })).toBe(over)
  })
})

describe('summarizeGame', () => {
  it('is null while the game is being played', () => {
    expect(summarizeGame(newGame())).toBeNull()
  })

  it('collects the stats of a game lost to the torch', () => {
    let g = newGame()
    for (let i = 0; i < 3; i++) g = changeHeroHealth(g, 0, -1)
    for (let i = 0; i < 2; i++) g = changeHeroFocus(g, 1, -1)
    for (let i = 0; i < 20; i++) g = changeHeroHealth(g, 1, -1)
    g = loseToTorch(g)
    const summary = summarizeGame(g)
    expect(summary).toMatchObject({
      id: 'g1',
      startedAt: 1000,
      endedAt: 5000,
      result: 'defeat',
      cause: 'torch',
      act: 1,
      heroCount: 2,
      bossId: null,
      closestToSkull: 0,
    })
    expect(summary?.turns).toBe(g.stats.turns)
    expect(summary?.turns).toBeGreaterThan(0)
    expect(summary?.heroes).toEqual([
      {
        heroId: 'sir-lanon',
        customName: null,
        playerName: 'Ann',
        damageTaken: 3,
        focusSpent: 0,
        knockouts: 0,
      },
      {
        heroId: 'wyn',
        customName: null,
        playerName: '',
        damageTaken: g.heroes[1]!.maxHealth,
        focusSpent: 2,
        knockouts: 1,
      },
    ])
  })

  it('records a victory with the boss and no cause', () => {
    let g = enterLair({ ...newGame(), lairFilled: 2 }, 'dragon')
    // Cover every altar so nothing blocks the damage.
    g = { ...g, boss: { ...g.boss!, coveredAltars: [0, 1, 2, 3, 4, 5, 6, 7, 8] } }
    while (g.status === 'playing') g = damageBoss(g, NOW)
    expect(summarizeGame(g)).toMatchObject({
      result: 'victory',
      cause: null,
      act: 2,
      bossId: 'dragon',
    })
  })

  it('orders heroes by seat', () => {
    const g = exhaustDungeon(newGame([{ heroId: 'wyn' }, { heroId: 'gerrund' }]), NOW)
    const summary = summarizeGame({ ...g, heroes: g.heroes.toReversed() })
    expect(summary?.cause).toBe('exhausted')
    expect(summary?.heroes.map((h) => [h.heroId, h.customName])).toEqual([
      ['wyn', null],
      ['gerrund', null],
    ])
  })

  it('produces a valid history entry', () => {
    expect(isFinishedGame(summarizeGame(exhaustDungeon(newGame(), NOW)))).toBe(true)
    expect(isFinishedGame({ id: 'broken' })).toBe(false)
    const tracked = summarizeGame(exhaustDungeon(newGame(), NOW), 42_000)
    expect(tracked?.activeMs).toBe(42_000)
    expect(isFinishedGame(tracked)).toBe(true)
    expect(isFinishedGame({ ...tracked, activeMs: -1 })).toBe(false)
  })
})

describe('playTime', () => {
  it('is the time from start to end, never negative', () => {
    expect(playTime({ startedAt: 1000, endedAt: 61_000 })).toBe(60_000)
    expect(playTime({ startedAt: 5000, endedAt: 1000 })).toBe(0)
  })

  it('is the active play time where it was tracked (#22)', () => {
    expect(playTime({ startedAt: 1000, endedAt: 999_000, activeMs: 30_000 })).toBe(30_000)
    expect(playTime({ startedAt: 1000, endedAt: 999_000, activeMs: 0 })).toBe(0)
  })
})

describe('historyTotals', () => {
  it('is empty without games', () => {
    expect(historyTotals([])).toEqual({
      played: 0,
      wins: 0,
      winRate: null,
      perBoss: [],
      lostBeforeLair: 0,
      mostPlayed: [],
    })
  })

  it('counts games, wins, the win rate and the win rate per boss', () => {
    const totals = historyTotals([
      entry({ id: '1', result: 'victory', cause: null, act: 2, bossId: 'dragon' }),
      entry({ id: '2', result: 'defeat', act: 2, bossId: 'dragon' }),
      entry({ id: '3', result: 'victory', cause: null, act: 2, bossId: 'hydra' }),
      entry({ id: '4', result: 'defeat', cause: 'goblins' }),
    ])
    expect(totals.played).toBe(4)
    expect(totals.wins).toBe(2)
    expect(totals.winRate).toBe(0.5)
    expect(totals.perBoss).toEqual([
      { bossId: 'dragon', played: 2, wins: 1 },
      { bossId: 'hydra', played: 1, wins: 1 },
    ])
    expect(totals.lostBeforeLair).toBe(1)
  })

  it('finds the most played hero, counting custom heroes of old records by name', () => {
    const totals = historyTotals([
      entry({ heroes: [hero('wyn'), hero(null, 'Promo')] }),
      entry({ heroes: [hero('wyn'), hero(null, ' promo ')] }),
      entry({ heroes: [hero('sir-lanon'), hero(null, 'Promo')] }),
    ])
    expect(totals.mostPlayed).toEqual([{ hero: hero(null, 'Promo'), played: 3 }])
  })

  it('lists every hero tied for most played, and counts a hero once per game', () => {
    const totals = historyTotals([
      entry({ heroes: [hero(null, 'Twin'), hero(null, 'Twin')] }),
      entry({ heroes: [hero('wyn'), hero('sir-lanon')] }),
      entry({ heroes: [hero('wyn'), hero(null, 'Twin')] }),
    ])
    expect(totals.mostPlayed.map((r) => [r.hero.heroId ?? r.hero.customName, r.played])).toEqual([
      ['Twin', 2],
      ['wyn', 2],
    ])
  })
})
