import { lairHeartSlots, minionById } from '@/data'
import type { Game, MinionState } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'

/** What a minion card shows, for a base minion or a custom one. */
export interface MinionView {
  readonly name: string
  /** Art slot id: `minion-<id>`, or `minion-custom`. */
  readonly artId: string
  readonly defense: number
  readonly speed: number
  /** The enemy action summary, or a pointer to the card for a custom minion. */
  readonly action: string
  readonly custom: boolean
}

export function minionView(minion: MinionState): MinionView {
  const data = minion.minionId ? minionById(minion.minionId) : undefined
  if (data) {
    return {
      name: localized(data.name),
      artId: data.id,
      defense: data.defense,
      speed: data.speed,
      action: localized(data.enemyAction),
      custom: false,
    }
  }
  return {
    name: minion.custom?.name ?? '',
    artId: 'custom',
    defense: minion.custom?.defense ?? 0,
    speed: minion.custom?.speed ?? 0,
    action: m.minion_custom_action(),
    custom: true,
  }
}

/**
 * What changed between two renders of the minions, as one sentence for screen readers:
 * a minion appearing, a Health change, a kill with its torch and Lair side effects, or a
 * defeated card being removed. Undo reads the same way (a kill undone is "Health 1 of 6").
 * Minions are matched by uid.
 */
export function describeMinionChanges(prev: Game, next: Game): string {
  const parts: string[] = []
  for (const minion of next.minions) {
    const before = prev.minions.find((x) => x.uid === minion.uid)
    const name = minionView(minion).name
    if (!before) {
      // A defeated card coming back can only be Undo of "Remove card".
      parts.push(
        minion.killed ? m.minion_announce_restored({ name }) : m.minion_announce_appears({ name }),
      )
      continue
    }
    if (before === minion) continue
    if (!before.killed && minion.killed) {
      parts.push(
        m.minion_announce_killed({
          name,
          steps: Math.max(0, prev.torch - next.torch),
          filled: next.lairFilled,
          slots: lairHeartSlots(next.heroCount),
        }),
      )
    } else if (before.health !== minion.health) {
      parts.push(m.minion_announce_health({ name, value: minion.health, max: minion.maxHealth }))
    }
  }
  for (const minion of prev.minions) {
    if (!next.minions.some((x) => x.uid === minion.uid)) {
      parts.push(m.minion_announce_removed({ name: minionView(minion).name }))
    }
  }
  return parts.join(' ')
}
