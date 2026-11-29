import {
  BOSS_HEALTH_MAX,
  BOSSES,
  bossById,
  EQUIPMENT_SLOTS,
  GOBLINS,
  goblinBySlot,
  HERO_COUNTS,
  HEROES,
  heroById,
  isValidCustomHero,
  lairHeartSlots,
  LEGENDARY_SETS,
  LOOT,
  MINIONS,
  SPELLS,
  TORCH_LAYOUTS,
  torchStart,
  type TorchSpaceType,
} from '@/data'

import { allNames } from './checklist'

describe('counts', () => {
  it('has the whole base game', () => {
    expect(HEROES).toHaveLength(8)
    expect(LOOT).toHaveLength(26)
    expect(SPELLS).toHaveLength(14)
    expect(MINIONS).toHaveLength(8)
    expect(GOBLINS).toHaveLength(4)
    expect(BOSSES).toHaveLength(6)
    expect(TORCH_LAYOUTS[1].spaces).toHaveLength(21)
    expect(TORCH_LAYOUTS[2].spaces).toHaveLength(21)
  })

  it('splits loot into 10 standard and 4 legendary sets of 4', () => {
    expect(LOOT.filter((card) => card.rarity === 'standard')).toHaveLength(10)
    for (const set of LEGENDARY_SETS) {
      const pieces = LOOT.filter((card) => card.legendarySet === set.id)
      expect(pieces).toHaveLength(4)
      expect(pieces.every((card) => card.rarity === 'legendary')).toBe(true)
    }
    expect(LOOT.filter((card) => card.rarity === 'standard' && card.legendarySet)).toEqual([])
  })

  it('has only base-game content (Stories is modelled but not added)', () => {
    const all = [...HEROES, ...LOOT, ...SPELLS, ...MINIONS, ...GOBLINS, ...BOSSES]
    expect(all.every((entry) => entry.set === 'base')).toBe(true)
  })
})

describe('ids', () => {
  it.each([
    ['heroes', HEROES],
    ['loot', LOOT],
    ['spells', SPELLS],
    ['minions', MINIONS],
    ['goblins', GOBLINS],
    ['bosses', BOSSES],
  ] as const)('%s have unique kebab-case ids', (_, list) => {
    const ids = list.map((entry) => entry.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('looks entries up by id', () => {
    expect(heroById('sir-lanon')?.stats.defense).toBe(5)
    expect(bossById('dragon')?.name.de).toBe('Der Drache')
    expect(heroById('nobody')).toBeUndefined()
    expect(goblinBySlot(3).id).toBe('shooty')
  })
})

describe('names', () => {
  it('gives every name and effect text in both languages', () => {
    const blank = allNames().filter(({ name }) => !name.en.trim() || !name.de.trim())
    expect(blank).toEqual([])
  })

  it('marks exactly the names confirmed from the German cards as verified', () => {
    const verified = allNames()
      .filter(({ name }) => name.deVerified)
      .map(({ name }) => name.de)
      .toSorted()
    expect(verified).toEqual(
      [
        'Akt 1',
        'Akt 2',
        'Der Drache',
        'Feuer speien',
        'Flammeninferno',
        'Göttliche Macht',
        'Hammer',
        'Heilende Hand',
        'Menschen-Paladin',
        'Sir Lanon',
      ].toSorted(),
    )
  })
})

describe('heroes', () => {
  it('matches Sir Lanon’s mat (owner’s photo)', () => {
    const lanon = heroById('sir-lanon')
    expect(lanon?.stats).toEqual({
      health: 8,
      focus: 5,
      speed: 3,
      defense: 5,
      dice: { str: 3, agi: 1, int: 2 },
    })
    expect(lanon?.ability.check).toEqual({ die: 'int', target: 4 })
    expect(lanon?.matEntries.map((entry) => entry.name.de)).toEqual(['Hammer', 'Heilende Hand'])
  })

  it('validates custom heroes: name, max Health and max Focus required', () => {
    expect(isValidCustomHero({ name: 'Bob', maxHealth: 7, maxFocus: 4 })).toBe(true)
    expect(
      isValidCustomHero({
        name: 'Bob',
        maxHealth: 7,
        maxFocus: 4,
        speed: 3,
        defense: 2,
        dice: { str: 2 },
      }),
    ).toBe(true)
    expect(isValidCustomHero({ name: '  ', maxHealth: 7, maxFocus: 4 })).toBe(false)
    expect(isValidCustomHero({ name: 'Bob', maxHealth: 0, maxFocus: 4 })).toBe(false)
    expect(isValidCustomHero({ name: 'Bob', maxHealth: 7, maxFocus: 1.5 })).toBe(false)
    expect(isValidCustomHero({ name: 'Bob', maxHealth: 7, maxFocus: 4, speed: -1 })).toBe(false)
  })
})

describe('bosses', () => {
  it('keeps altars on the 0–8 health track', () => {
    for (const boss of BOSSES) {
      for (const altar of boss.altars) {
        expect(altar).toBeGreaterThanOrEqual(0)
        expect(altar).toBeLessThanOrEqual(BOSS_HEALTH_MAX)
      }
    }
  })

  it('matches the Dragon card (owner’s photo)', () => {
    const dragon = bossById('dragon')
    expect(dragon).toMatchObject({
      speed: 3,
      defense: 8,
      altars: [3],
      counterAttack: {
        melee: { kind: 'attack', modifier: 4 },
        missile: { kind: 'attack', modifier: 3 },
        spell: { kind: 'focus', modifier: -2 },
      },
    })
  })
})

describe('goblins', () => {
  it('fill the numbered slots 1–4 once each', () => {
    expect(GOBLINS.map((goblin) => goblin.slot).toSorted((a, b) => a - b)).toEqual([1, 2, 3, 4])
  })
})

const spaceTypes = (act: 1 | 2) => TORCH_LAYOUTS[act].spaces.map((space) => space.type)

describe('torch track', () => {
  const B: TorchSpaceType = 'blank'
  const G: TorchSpaceType = 'goblin'
  const E: TorchSpaceType = 'enemy'
  const S: TorchSpaceType = 'skull'

  it('lists Act 1 in play order', () => {
    // prettier-ignore
    expect(spaceTypes(1)).toEqual([
      B, B, B, B, G, E, B, G,
      E, G, E, B, G, E,
      B, G, E, B, G, E, S,
    ])
  })

  it('lists Act 2 in play order', () => {
    // prettier-ignore
    expect(spaceTypes(2)).toEqual([
      B, B, E, G, E, B, E, G,
      B, E, G, E, B, E,
      G, E, B, E, E, E, S,
    ])
  })

  it.each([1, 2] as const)('Act %s has a start space for every hero count', (act) => {
    const layout = TORCH_LAYOUTS[act]
    for (const count of HERO_COUNTS) {
      const start = torchStart(act, count)
      expect(layout.spaces[start]?.startFor).toContain(count)
    }
    expect(torchStart(act, 4)).toBe(0)
    expect(torchStart(act, 3)).toBe(4)
    expect(torchStart(act, 2)).toBe(7)
  })

  it.each([1, 2] as const)('Act %s snakes across rows of 8, 6 and 7', (act) => {
    const { spaces, rowLengths } = TORCH_LAYOUTS[act]
    expect(rowLengths).toEqual([8, 6, 7])
    expect(spaces.map((space) => space.index)).toEqual(spaces.map((_, i) => i))
    expect(spaces[0]).toMatchObject({ row: 0, column: 0 })
    expect(spaces[7]).toMatchObject({ row: 0, column: 7 })
    expect(spaces[8]).toMatchObject({ row: 1, column: 5 })
    expect(spaces[13]).toMatchObject({ row: 1, column: 0 })
    expect(spaces[14]).toMatchObject({ row: 2, column: 0 })
    expect(spaces[20]).toMatchObject({ row: 2, column: 6, type: 'skull' })
    expect(spaces.filter((space) => space.type === 'skull')).toHaveLength(1)
  })
})

describe('rules', () => {
  it('has a Lair heart slot per hero and the hero equipment slots', () => {
    expect(HERO_COUNTS.map(lairHeartSlots)).toEqual([2, 3, 4])
    expect(EQUIPMENT_SLOTS).toEqual({ hand: 2, garb: 1, trinket: 2, spell: 2 })
  })
})
