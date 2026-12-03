import { GOBLIN_HEALTH, goblinById, type Goblin, type GoblinSlot } from '@/data'
import type { Game, GoblinInPlay } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'

export interface GoblinView {
  readonly spot: GoblinSlot
  readonly name: string
  readonly health: number
  readonly defense: number
  readonly behaviour: string
  /** The drawn type's art slot, `goblin-1` … `goblin-4`. */
  readonly artSlot: `goblin-${GoblinSlot}`
  /** CSS colour of the mat spot, e.g. `var(--goblin-2)`. */
  readonly color: string
}

function goblinData(goblin: GoblinInPlay): Goblin | undefined {
  return goblinById(goblin.goblinId)
}

/** A goblin in play as the board shows it: number and colour from its spot, the rest from its type. */
export function goblinView(goblin: GoblinInPlay): GoblinView {
  const data = goblinData(goblin)
  return {
    spot: goblin.spot,
    name: data ? localized(data.name) : goblin.goblinId,
    health: GOBLIN_HEALTH,
    defense: data?.defense ?? 0,
    behaviour: data ? localized(data.behaviour) : '',
    artSlot: `goblin-${data?.slot ?? goblin.spot}`,
    color: `var(--goblin-${goblin.spot})`,
  }
}

const same = (a: GoblinInPlay, b: GoblinInPlay) => a.spot === b.spot && a.goblinId === b.goblinId

/**
 * What changed in the goblins between two renders, as one sentence for screen readers,
 * e.g. "Goblin 3, Shooty, joins. Goblins in play: 3." A kill and an undone add both read
 * "back in the pool"; an undone kill is the goblin joining again. Empty when nothing changed.
 */
export function describeGoblinChanges(prev: Game, next: Game): string {
  const parts: string[] = []
  for (const goblin of next.goblins) {
    if (!prev.goblins.some((g) => same(g, goblin))) {
      parts.push(m.goblin_announce_added({ slot: goblin.spot, name: goblinView(goblin).name }))
    }
  }
  for (const goblin of prev.goblins) {
    if (!next.goblins.some((g) => same(g, goblin))) {
      parts.push(m.goblin_announce_removed({ slot: goblin.spot, name: goblinView(goblin).name }))
    }
  }
  if (parts.length === 0) return ''
  parts.push(m.goblin_announce_count({ count: next.goblins.length }))
  return parts.join(' ')
}
