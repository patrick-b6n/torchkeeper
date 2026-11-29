import { ChevronRight } from 'lucide-react'

import { DefenseIcon, DieIcon, FocusIcon, SpeedIcon } from '@/components/icons/icons'
import type { DieKind, HeroAbility } from '@/data'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import type { HeroView } from './heroView'

const DICE: readonly DieKind[] = ['str', 'agi', 'int']

const DICE_LABEL: Record<DieKind, () => string> = {
  str: m.setup_custom_dice_str,
  agi: m.setup_custom_dice_agi,
  int: m.setup_custom_dice_int,
}

/**
 * Speed, Defense and the STR / AGI / INT dice, read-only. Each value is an icon plus a
 * number with a hidden label, so it never relies on colour. Stats a custom hero didn't
 * enter are left out; with none at all, nothing is rendered.
 */
export function HeroStats({ hero, className }: { hero: HeroView; className?: string }) {
  const items = [
    hero.speed !== undefined && {
      key: 'speed',
      icon: <SpeedIcon className="size-5" />,
      label: m.icon_speed(),
      value: hero.speed,
    },
    hero.defense !== undefined && {
      key: 'defense',
      icon: <DefenseIcon className="size-5" />,
      label: m.icon_defense(),
      value: hero.defense,
    },
    ...DICE.map(
      (die) =>
        hero.dice[die] !== undefined && {
          key: die,
          icon: <DieIcon kind={die} className="size-5" />,
          label: DICE_LABEL[die](),
          value: hero.dice[die],
        },
    ),
  ].filter((item) => item !== false)

  if (items.length === 0) return null

  return (
    <ul
      aria-label={m.hero_stats()}
      className={cn(
        'flex flex-wrap items-center gap-x-2.5 gap-y-1 font-banner text-xl font-bold text-ink tabular-nums',
        className,
      )}
    >
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-0.5">
          {item.icon}
          <span className="sr-only">{item.label}</span>
          {item.value}
        </li>
      ))}
    </ul>
  )
}

function CheckLabel({ check }: { check: NonNullable<HeroAbility['check']> }) {
  const dice = check.die === 'any' ? m.hero_check_any() : DICE_LABEL[check.die]()
  return (
    <span className="flex items-center gap-1 font-banner text-lg font-bold">
      {check.die === 'any' ? (
        <span aria-hidden="true">{m.hero_check_any_short()}</span>
      ) : (
        <DieIcon kind={check.die} className="size-6" />
      )}
      <span aria-hidden="true">{check.target}+</span>
      <span className="sr-only">{m.hero_check({ dice, target: check.target })}</span>
    </span>
  )
}

/**
 * The special ability as a one-line reminder ("Ability: Seeking Bolt"), collapsed by
 * default. Opening it shows the check, the Focus cost and the effect in our own words.
 */
export function HeroAbilityReminder({ ability }: { ability: HeroAbility }) {
  return (
    <details className="group rounded-md border-2 border-wood-900/30">
      <summary className="flex min-h-tap cursor-pointer list-none items-center gap-2 px-2 text-ink [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden
          className="size-6 shrink-0 transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        <span className="min-w-0 py-1 leading-tight">
          <span className="font-banner text-lg font-bold tracking-wide uppercase">
            {m.hero_ability()}:
          </span>{' '}
          {localized(ability.name)}
        </span>
      </summary>
      <div className="flex flex-col gap-2 px-3 pb-3 text-ink">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {ability.check && <CheckLabel check={ability.check} />}
          {ability.focusCost !== undefined && (
            <span className="flex items-center gap-1 font-banner text-lg font-bold text-focus-dark">
              <FocusIcon className="size-6" />
              <span aria-hidden="true">{ability.focusCost}</span>
              <span className="sr-only">{m.hero_ability_cost({ cost: ability.focusCost })}</span>
            </span>
          )}
          {ability.free && (
            <span className="rounded bg-wood-900/15 px-2 py-0.5 text-sm font-semibold">
              {m.hero_ability_free()}
            </span>
          )}
        </div>
        <p>{localized(ability.effect)}</p>
      </div>
    </details>
  )
}
