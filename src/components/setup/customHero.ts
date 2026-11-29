import type { CustomHeroInput, DieKind } from '@/data'

/** Starting values for a new custom hero: the middle of the base heroes' range. */
const DEFAULT_HEALTH = 6
const DEFAULT_FOCUS = 6

/** Name length cap, so a name still fits on a hero panel. */
export const NAME_MAX_LENGTH = 24

export type OptionalStat = 'speed' | 'defense' | DieKind

/** What the custom hero form edits. Optional stats at 0 mean "not entered". */
export type CustomHeroForm = { name: string; maxHealth: number; maxFocus: number } & Record<
  OptionalStat,
  number
>

export function customHeroForm(custom: CustomHeroInput | null): CustomHeroForm {
  return {
    name: custom?.name ?? '',
    maxHealth: custom?.maxHealth ?? DEFAULT_HEALTH,
    maxFocus: custom?.maxFocus ?? DEFAULT_FOCUS,
    speed: custom?.speed ?? 0,
    defense: custom?.defense ?? 0,
    str: custom?.dice?.str ?? 0,
    agi: custom?.dice?.agi ?? 0,
    int: custom?.dice?.int ?? 0,
  }
}

/** Optional stats left at 0 count as "not entered" and are left out. */
export function toCustomHero(form: CustomHeroForm): CustomHeroInput {
  const dice = Object.fromEntries(
    (['str', 'agi', 'int'] as const).filter((k) => form[k] > 0).map((k) => [k, form[k]]),
  )
  return {
    name: form.name.trim(),
    maxHealth: form.maxHealth,
    maxFocus: form.maxFocus,
    ...(form.speed > 0 && { speed: form.speed }),
    ...(form.defense > 0 && { defense: form.defense }),
    ...(Object.keys(dice).length > 0 && { dice }),
  }
}
