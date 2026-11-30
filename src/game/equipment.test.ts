import { LEGENDARY_SETS } from '@/data'

import {
  cardSlotType,
  coveredMatEntries,
  createGame,
  CUSTOM_ITEM_MAX_LENGTH,
  discardItem,
  equipItem,
  equippedCount,
  findCard,
  legendarySets,
  swapHands,
  type EquippedItem,
  type Game,
} from '.'

const card = (id: string): EquippedItem => ({ kind: 'card', id })
const custom = (name: string): EquippedItem => ({ kind: 'custom', name })

function newGame(): Game {
  return createGame(
    { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }, { heroId: 'ethairna' }] },
    { id: 'g', now: 0 },
  )
}

const hero = (game: Game, seat: number) => game.heroes.find((h) => h.seat === seat)!

describe('mat entries', () => {
  it('starts with both mat entries uncovered', () => {
    expect(coveredMatEntries(hero(newGame(), 0))).toEqual([])
  })

  it('Hand loot covers the entry of its slot, and discarding uncovers it', () => {
    let g = equipItem(newGame(), 0, 'hand', 1, card('crossbow'))
    expect(coveredMatEntries(hero(g, 0))).toEqual([1])
    g = equipItem(g, 0, 'hand', 0, card('sun-hammer'))
    expect(coveredMatEntries(hero(g, 0))).toEqual([0, 1])
    g = discardItem(g, 0, 'hand', 1)
    expect(coveredMatEntries(hero(g, 0))).toEqual([0])
    g = discardItem(g, 0, 'hand', 0)
    expect(coveredMatEntries(hero(g, 0))).toEqual([])
  })

  it('a custom item in a Hand slot covers the entry too', () => {
    const g = equipItem(newGame(), 0, 'hand', 0, custom('Promo Sword'))
    expect(coveredMatEntries(hero(g, 0))).toEqual([0])
  })

  it('swapping hands moves the loot onto the other entry', () => {
    let g = equipItem(newGame(), 0, 'hand', 0, card('crossbow'))
    g = swapHands(g, 0)
    expect(hero(g, 0).equipment.hand).toEqual([null, card('crossbow')])
    expect(coveredMatEntries(hero(g, 0))).toEqual([1])
  })

  it('swapping empty hands, discarding an empty slot and other slots change nothing', () => {
    const g = newGame()
    expect(swapHands(g, 0)).toBe(g)
    expect(discardItem(g, 0, 'trinket', 0)).toBe(g)
    const garbed = equipItem(g, 0, 'garb', 0, card('elven-chain'))
    expect(coveredMatEntries(hero(garbed, 0))).toEqual([])
  })
})

describe('equipping', () => {
  it('fills every slot type and leaves the other heroes alone', () => {
    const start = newGame()
    let g = start
    g = equipItem(g, 1, 'hand', 0, card('crossbow'))
    g = equipItem(g, 1, 'garb', 0, card('violet-cape'))
    g = equipItem(g, 1, 'trinket', 1, card('jade-figurine'))
    g = equipItem(g, 1, 'spell', 0, card('chain-lightning'))
    expect(hero(g, 1).equipment).toEqual({
      hand: [card('crossbow'), null],
      garb: [card('violet-cape')],
      trinket: [null, card('jade-figurine')],
      spell: [card('chain-lightning'), null],
    })
    expect(equippedCount(hero(g, 1))).toBe(4)
    expect(hero(g, 0)).toBe(hero(start, 0))
  })

  it('never mutates the input game', () => {
    const g = newGame()
    const before = JSON.stringify(g)
    equipItem(g, 0, 'hand', 0, card('crossbow'))
    expect(JSON.stringify(g)).toBe(before)
  })

  it('rejects a card in the wrong slot type, an unknown card and a missing slot', () => {
    const g = newGame()
    expect(equipItem(g, 0, 'garb', 0, card('crossbow'))).toBe(g)
    expect(equipItem(g, 0, 'hand', 0, card('chain-lightning'))).toBe(g)
    expect(equipItem(g, 0, 'spell', 0, card('crossbow'))).toBe(g)
    expect(equipItem(g, 0, 'hand', 0, card('no-such-card'))).toBe(g)
    expect(equipItem(g, 0, 'garb', 1, card('elven-chain'))).toBe(g)
    expect(equipItem(g, 0, 'hand', -1, card('crossbow'))).toBe(g)
    expect(equipItem(g, 9, 'hand', 0, card('crossbow'))).toBe(g)
  })

  it('replaces what was in the slot in one step', () => {
    let g = equipItem(newGame(), 0, 'trinket', 0, card('ruby-figurine'))
    g = equipItem(g, 0, 'trinket', 0, card('amethyst-figurine'))
    expect(hero(g, 0).equipment.trinket).toEqual([card('amethyst-figurine'), null])
    expect(findCard(g, 'ruby-figurine')).toBeNull()
  })

  it('equipping the same item again is a no-op', () => {
    const g = equipItem(newGame(), 0, 'spell', 1, card('chain-lightning'))
    expect(equipItem(g, 0, 'spell', 1, card('chain-lightning'))).toBe(g)
    const c = equipItem(g, 0, 'garb', 0, custom('Cape'))
    expect(equipItem(c, 0, 'garb', 0, custom(' Cape '))).toBe(c)
  })

  it('trims and limits custom names, and rejects empty ones', () => {
    const g = newGame()
    expect(equipItem(g, 0, 'garb', 0, custom('   '))).toBe(g)
    const named = equipItem(g, 0, 'garb', 0, custom('  Cloak of Stars  '))
    expect(hero(named, 0).equipment.garb[0]).toEqual(custom('Cloak of Stars'))
    const long = equipItem(g, 0, 'garb', 0, custom('x'.repeat(80)))
    expect(hero(long, 0).equipment.garb[0]).toEqual(custom('x'.repeat(CUSTOM_ITEM_MAX_LENGTH)))
  })

  it('knows the slot type of every card', () => {
    expect(cardSlotType('crossbow')).toBe('hand')
    expect(cardSlotType('elven-chain')).toBe('garb')
    expect(cardSlotType('jade-figurine')).toBe('trinket')
    expect(cardSlotType('chain-lightning')).toBe('spell')
    expect(cardSlotType('nope')).toBeNull()
  })
})

describe('unique cards', () => {
  it('a card held by one hero cannot be equipped by another', () => {
    const g = equipItem(newGame(), 0, 'hand', 0, card('crossbow'))
    expect(equipItem(g, 1, 'hand', 0, card('crossbow'))).toBe(g)
    expect(findCard(g, 'crossbow')).toEqual({ seat: 0, slot: 'hand', index: 0 })
  })

  it('nor twice by the same hero', () => {
    const g = equipItem(newGame(), 0, 'spell', 0, card('chain-lightning'))
    expect(equipItem(g, 0, 'spell', 1, card('chain-lightning'))).toBe(g)
  })

  it('is free again once discarded', () => {
    let g = equipItem(newGame(), 0, 'hand', 0, card('crossbow'))
    g = discardItem(g, 0, 'hand', 0)
    expect(findCard(g, 'crossbow')).toBeNull()
    g = equipItem(g, 2, 'hand', 1, card('crossbow'))
    expect(findCard(g, 'crossbow')).toEqual({ seat: 2, slot: 'hand', index: 1 })
  })

  it('custom items may repeat', () => {
    let g = equipItem(newGame(), 0, 'garb', 0, custom('Cloak'))
    g = equipItem(g, 1, 'garb', 0, custom('Cloak'))
    expect(hero(g, 1).equipment.garb[0]).toEqual(custom('Cloak'))
  })
})

describe('legendary sets', () => {
  const bear = LEGENDARY_SETS.find((s) => s.id === 'bear')!

  it('counts pieces per set with the matching bonus, and none without legendary loot', () => {
    let g = equipItem(newGame(), 0, 'hand', 0, card('crossbow'))
    expect(legendarySets(hero(g, 0))).toEqual([])

    g = equipItem(g, 0, 'hand', 1, card('great-axe-of-the-bear'))
    expect(legendarySets(hero(g, 0))).toEqual([{ set: bear, count: 1, total: 4, bonus: null }])

    g = equipItem(g, 0, 'garb', 0, card('studded-jerkin-of-the-bear'))
    expect(legendarySets(hero(g, 0))[0]).toMatchObject({ count: 2, bonus: bear.bonus[2] })

    g = equipItem(g, 0, 'hand', 0, card('throwing-axes-of-the-bear'))
    expect(legendarySets(hero(g, 0))[0]).toMatchObject({ count: 3, bonus: bear.bonus[3] })

    g = equipItem(g, 0, 'trinket', 0, card('war-horn-of-the-bear'))
    expect(legendarySets(hero(g, 0))[0]).toMatchObject({ count: 4, bonus: bear.bonus[4] })
  })

  it('tracks several sets apart, per hero, and drops back when a piece is discarded', () => {
    let g = equipItem(newGame(), 0, 'hand', 0, card('great-axe-of-the-bear'))
    g = equipItem(g, 0, 'garb', 0, card('studded-jerkin-of-the-bear'))
    g = equipItem(g, 0, 'hand', 1, card('long-sword-of-the-lion'))
    g = equipItem(g, 1, 'trinket', 0, card('war-horn-of-the-bear'))
    expect(legendarySets(hero(g, 0)).map((s) => [s.set.id, s.count])).toEqual([
      ['bear', 2],
      ['lion', 1],
    ])
    expect(legendarySets(hero(g, 1)).map((s) => [s.set.id, s.count])).toEqual([['bear', 1]])

    g = discardItem(g, 0, 'garb', 0)
    expect(legendarySets(hero(g, 0))[0]).toMatchObject({ count: 1, bonus: null })
  })

  it('never changes any stat', () => {
    let g = newGame()
    const before = hero(g, 0)
    for (const id of ['great-axe-of-the-bear', 'throwing-axes-of-the-bear']) {
      g = equipItem(g, 0, 'hand', id === 'great-axe-of-the-bear' ? 0 : 1, card(id))
    }
    const after = hero(g, 0)
    expect([after.health, after.maxHealth, after.focus, after.maxFocus]).toEqual([
      before.health,
      before.maxHealth,
      before.focus,
      before.maxFocus,
    ])
  })
})
