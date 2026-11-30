import { goblinBySlot } from '@/data'
import type { Game } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'

/**
 * What changed in the goblins between two renders, as one sentence for screen readers,
 * e.g. "Goblin 3, Shooty, joins. Goblins in play: 3." A kill and an undone add both read
 * "back in the pool"; an undone kill is the goblin joining again. Empty when nothing changed.
 */
export function describeGoblinChanges(prev: Game, next: Game): string {
  const parts: string[] = []
  for (const slot of next.goblins) {
    if (!prev.goblins.includes(slot)) {
      parts.push(m.goblin_announce_added({ slot, name: localized(goblinBySlot(slot).name) }))
    }
  }
  for (const slot of prev.goblins) {
    if (!next.goblins.includes(slot)) {
      parts.push(m.goblin_announce_removed({ slot, name: localized(goblinBySlot(slot).name) }))
    }
  }
  if (parts.length === 0) return ''
  parts.push(m.goblin_announce_count({ count: next.goblins.length }))
  return parts.join(' ')
}
