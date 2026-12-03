import {
  heroById,
  LEGENDARY_SETS,
  LOOT,
  lootById,
  SPELLS,
  spellById,
  type Check,
  type HeroMatEntry,
  type LegendarySetId,
} from '@/data'
import type { EquipmentSlotType, EquippedItem, HeroState } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'

export const SLOT_LABEL: Record<EquipmentSlotType, () => string> = {
  hand: m.icon_slot_hand,
  garb: m.icon_slot_garb,
  trinket: m.icon_slot_trinket,
  spell: m.icon_slot_spell,
}

export const PICK_TITLE: Record<EquipmentSlotType, () => string> = {
  hand: m.equip_pick_title_hand,
  garb: m.equip_pick_title_garb,
  trinket: m.equip_pick_title_trinket,
  spell: m.equip_pick_title_spell,
}

/** A card as the picker and the slots show it: name, one-line summary and extras. */
export interface CardView {
  readonly id: string
  readonly name: string
  readonly summary: string
  /** Set name for legendary loot. */
  readonly legendarySet?: string
  /** Spells only. */
  readonly check?: Check
  readonly focusCost?: number
}

function setName(id: LegendarySetId): string {
  const set = LEGENDARY_SETS.find((s) => s.id === id)
  return set ? localized(set.name) : id
}

export function cardView(id: string): CardView | null {
  const loot = lootById(id)
  if (loot) {
    return {
      id,
      name: localized(loot.name),
      summary: localized(loot.effect),
      legendarySet: loot.legendarySet && setName(loot.legendarySet),
    }
  }
  const spell = spellById(id)
  if (spell) {
    return {
      id,
      name: localized(spell.name),
      summary: localized(spell.effect),
      check: spell.check,
      focusCost: spell.focusCost,
    }
  }
  return null
}

/**
 * Every card that fits a slot type: legendary loot first, then the rest, each group sorted
 * by name in the current language.
 */
export function cardsFor(slot: EquipmentSlotType): CardView[] {
  const ids =
    slot === 'spell'
      ? SPELLS.map((s) => s.id)
      : LOOT.filter((l) => l.type === slot).map((l) => l.id)
  return ids
    .flatMap((id) => cardView(id) ?? [])
    .toSorted(
      (a, b) =>
        Number(Boolean(b.legendarySet)) - Number(Boolean(a.legendarySet)) ||
        a.name.localeCompare(b.name),
    )
}

/** A stable string for comparing items by content. */
export function itemKey(item: EquippedItem | null | undefined): string {
  if (!item) return ''
  return `card:${item.id}`
}

/** The name an equipped item is shown and announced with. */
export function itemName(item: EquippedItem): string {
  return cardView(item.id)?.name ?? item.id
}

/** The hero's two mat entries; `null` when the hero's data can't be found. */
export function matEntries(hero: HeroState): readonly HeroMatEntry[] | null {
  return heroById(hero.heroId)?.matEntries ?? null
}

/** Name of mat entry `index` ("Hammer"), or "Mat entry 1" when it isn't known. */
export function matEntryName(hero: HeroState, index: number): string {
  const entry = matEntries(hero)?.[index]
  return entry ? localized(entry.name) : m.equip_mat_entry({ number: index + 1 })
}

/**
 * Equipment changes between two versions of one hero, as sentences for screen readers:
 * "Sir Lanon equipped Long Sword of the Lion." A swap of the two hands is one sentence.
 */
export function describeEquipmentChanges(
  name: string,
  before: HeroState,
  after: HeroState,
): string[] {
  if (before.equipment === after.equipment) return []
  // Compared by content: after a reload, undo snapshots are separate copies.
  const [a, b] = before.equipment.hand.map(itemKey)
  const [c, d] = after.equipment.hand.map(itemKey)
  const swapped = a !== b && a === d && b === c
  const parts: string[] = []
  for (const slot of ['hand', 'garb', 'trinket', 'spell'] as const) {
    if (slot === 'hand' && swapped) {
      parts.push(m.equip_announce_swapped({ name }))
      continue
    }
    after.equipment[slot].forEach((item, i) => {
      const old = before.equipment[slot][i] ?? null
      if (itemKey(old) === itemKey(item)) return
      if (old) parts.push(m.equip_announce_discarded({ name, item: itemName(old) }))
      if (item) parts.push(m.equip_announce_equipped({ name, item: itemName(item) }))
    })
  }
  return parts
}
