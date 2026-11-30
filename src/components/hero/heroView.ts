import { describeEquipmentChanges } from '@/components/equipment/equipmentView'
import { heroById, type DicePool, type HeroAbility } from '@/data'
import type { HeroState } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'

/** What a hero panel shows about a hero besides the live counters. */
export type HeroView = {
  /** Art slot id part: `hero-<artId>`. */
  artId: string
  name: string
  /** Race and class, e.g. "Human Paladin". */
  title: string
  /** Missing only when the hero's data can't be found. */
  speed?: number
  defense?: number
  dice: Partial<DicePool>
  ability: HeroAbility | null
}

export function heroView(hero: HeroState): HeroView {
  const base = heroById(hero.heroId)
  if (base) {
    return {
      artId: base.id,
      name: localized(base.name),
      title: localized(base.title),
      speed: base.stats.speed,
      defense: base.stats.defense,
      dice: base.stats.dice,
      ability: base.ability,
    }
  }
  // Unknown id (data from a newer version): show the id rather than crash.
  return { artId: hero.heroId, name: hero.heroId, title: '', dice: {}, ability: null }
}

/** The hero's display name, for headings and announcements. */
export function heroName(hero: HeroState): string {
  return heroView(hero).name
}

/**
 * What changed between two renders of the heroes, as one sentence for screen readers:
 * new Health / Focus values (with the maximum), falling unconscious or waking up, and
 * equipped or discarded cards.
 * Empty when nothing a player would notice changed. Heroes are matched by seat.
 */
export function describeHeroChanges(
  prev: readonly HeroState[],
  next: readonly HeroState[],
): string {
  const parts: string[] = []
  for (const hero of next) {
    const before = prev.find((h) => h.seat === hero.seat)
    if (!before || before === hero) continue
    const name = heroName(hero)
    if (before.health !== hero.health) {
      parts.push(m.hero_announce_health({ name, value: hero.health, max: hero.maxHealth }))
    }
    if (before.focus !== hero.focus) {
      parts.push(m.hero_announce_focus({ name, value: hero.focus, max: hero.maxFocus }))
    }
    if (before.health > 0 && hero.health === 0) parts.push(m.hero_announce_unconscious({ name }))
    if (before.health === 0 && hero.health > 0) parts.push(m.hero_announce_awake({ name }))
    parts.push(...describeEquipmentChanges(name, before, hero))
  }
  return parts.join(' ')
}
