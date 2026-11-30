import { heroById, type Hero } from '@/data'
import { localized } from '@/i18n/localized'
import type { SeatChoice } from '@/store/setup'

import type { HeroCardInfo } from './HeroCard'

/** Longest player name, so it still fits on a hero panel. */
export const NAME_MAX_LENGTH = 24

export function baseHeroInfo(hero: Hero): HeroCardInfo {
  return {
    artId: hero.id,
    name: localized(hero.name),
    title: localized(hero.title),
    health: hero.stats.health,
    focus: hero.stats.focus,
  }
}

export function choiceInfo(choice: SeatChoice): HeroCardInfo | null {
  const hero = heroById(choice.heroId)
  return hero ? baseHeroInfo(hero) : null
}
