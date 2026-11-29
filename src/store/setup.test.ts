import {
  chooseCustom,
  chooseHero,
  emptyDraft,
  missingSeats,
  readDraft,
  setHeroCount,
  setPlayerName,
  takenHeroes,
  toGameSetup,
} from './setup'

describe('setup draft', () => {
  it('starts with 2 heroes and 4 empty seats', () => {
    const d = emptyDraft()
    expect(d.heroCount).toBe(2)
    expect(d.seats).toHaveLength(4)
    expect(missingSeats(d)).toEqual([0, 1])
    expect(toGameSetup(d)).toBeNull()
  })

  it('refuses a hero another seat in play has, and unknown heroes', () => {
    let d = chooseHero(emptyDraft(), 0, 'wyn')
    expect(chooseHero(d, 1, 'wyn')).toBe(d)
    expect(chooseHero(d, 1, 'nobody')).toBe(d)
    // The same seat may pick it again.
    d = chooseHero(d, 0, 'wyn')
    expect(takenHeroes(d)).toEqual(new Map([['wyn', 0]]))
  })

  it('ignores seats out of play', () => {
    const d = emptyDraft()
    expect(chooseHero(d, 2, 'wyn')).toBe(d)
    expect(setPlayerName(d, 3, 'Bo')).toBe(d)
  })

  it('refuses an invalid custom hero', () => {
    const d = emptyDraft()
    expect(chooseCustom(d, 0, { name: ' ', maxHealth: 5, maxFocus: 5 })).toBe(d)
    expect(chooseCustom(d, 0, { name: 'X', maxHealth: 0, maxFocus: 5 })).toBe(d)
  })

  it('builds the game setup with trimmed player names', () => {
    let d = setHeroCount(emptyDraft(), 3)
    d = chooseHero(d, 0, 'sir-lanon')
    d = chooseCustom(d, 1, { name: 'Brenna', maxHealth: 7, maxFocus: 4 })
    d = chooseHero(d, 2, 'wyn')
    d = setPlayerName(d, 0, '  Ann  ')
    expect(toGameSetup(d)).toEqual({
      seats: [
        { heroId: 'sir-lanon', playerName: 'Ann' },
        { custom: { name: 'Brenna', maxHealth: 7, maxFocus: 4 }, playerName: '' },
        { heroId: 'wyn', playerName: '' },
      ],
    })
    // Back to 2: only the first two seats count.
    expect(toGameSetup(setHeroCount(d, 2))?.seats).toHaveLength(2)
  })

  it('clears a hidden seat that repeats a hero when it comes back into play', () => {
    let d = setHeroCount(emptyDraft(), 3)
    d = chooseHero(d, 2, 'wyn')
    d = setHeroCount(d, 2)
    d = chooseHero(d, 0, 'wyn')
    d = setHeroCount(d, 4)
    expect(d.seats[0]?.choice).toEqual({ kind: 'hero', heroId: 'wyn' })
    expect(d.seats[2]?.choice).toBeNull()
  })

  it('reads a saved draft and repairs anything broken', () => {
    expect(readDraft(null)).toEqual(emptyDraft())
    expect(readDraft({ heroCount: 7, seats: 'x' })).toEqual(emptyDraft())
    const d = readDraft({
      heroCount: 3,
      seats: [
        { choice: { kind: 'hero', heroId: 'wyn' }, playerName: 'Ann' },
        { choice: { kind: 'hero', heroId: 'wyn' }, playerName: 3 },
        {
          choice: {
            kind: 'custom',
            custom: { name: 'B', maxHealth: 5, maxFocus: 2, dice: { str: 2, x: 1 } },
          },
        },
        { choice: { kind: 'hero', heroId: 'nobody' } },
      ],
    })
    expect(d.heroCount).toBe(3)
    expect(d.seats.map((s) => s.choice)).toEqual([
      { kind: 'hero', heroId: 'wyn' },
      null,
      { kind: 'custom', custom: { name: 'B', maxHealth: 5, maxFocus: 2, dice: { str: 2 } } },
      null,
    ])
    expect(d.seats.map((s) => s.playerName)).toEqual(['Ann', '', '', ''])
  })
})
