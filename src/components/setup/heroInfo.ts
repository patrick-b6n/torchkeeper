import { heroById, type CustomHeroInput, type Hero } from '@/data'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'
import type { SeatChoice } from '@/store/setup'

import type { HeroCardInfo } from './HeroCard'

/** Art slot id for custom heroes: they share one `hero-custom` slot. */
export const CUSTOM_HERO_ART = 'custom'

export function baseHeroInfo(hero: Hero): HeroCardInfo {
  return {
    artId: hero.id,
    name: localized(hero.name),
    title: localized(hero.title),
    health: hero.stats.health,
    focus: hero.stats.focus,
  }
}

export function customHeroInfo(custom: CustomHeroInput): HeroCardInfo {
  return {
    artId: CUSTOM_HERO_ART,
    name: custom.name,
    title: m.setup_custom_hero(),
    health: custom.maxHealth,
    focus: custom.maxFocus,
  }
}

export function choiceInfo(choice: SeatChoice): HeroCardInfo | null {
  if (choice.kind === 'custom') return customHeroInfo(choice.custom)
  const hero = heroById(choice.heroId)
  return hero ? baseHeroInfo(hero) : null
}
