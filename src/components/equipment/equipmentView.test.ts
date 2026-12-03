import { describe, expect, it } from 'vitest'

import { cardsFor } from './equipmentView'

describe('cardsFor', () => {
  it('lists legendary loot first, then the rest, each group by name', () => {
    for (const slot of ['hand', 'garb', 'trinket'] as const) {
      const cards = cardsFor(slot)
      const legendary = cards.filter((c) => c.legendarySet)
      const rest = cards.filter((c) => !c.legendarySet)
      expect(legendary.length).toBeGreaterThan(0)
      expect(cards).toEqual([...legendary, ...rest])
      for (const group of [legendary, rest]) {
        const names = group.map((c) => c.name)
        expect(names).toEqual(names.toSorted((a, b) => a.localeCompare(b)))
      }
    }
  })
})
