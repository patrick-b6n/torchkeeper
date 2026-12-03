import { useId } from 'react'

import { EquipmentButton } from '@/components/equipment/EquipmentDialog'
import { FocusIcon, HeartIcon, SkullIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Counter } from '@/components/theme/Counter'
import { Panel } from '@/components/theme/Panel'
import { SEAT_TONES } from '@/components/theme/seats'
import { SpellButton } from '@/components/theme/SpellButton'
import { Button } from '@/components/ui/button'
import { REST } from '@/data'
import {
  canRest,
  changeHeroFocus,
  changeHeroHealth,
  isUnconscious,
  restHero,
  type HeroState,
} from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { HeroAbilityDetails, HeroStats } from './HeroDetails'
import { heroView } from './heroView'

const step = (next: number, current: number): 1 | -1 => (next > current ? 1 : -1)

/**
 * One hero at the table: the banner ("Sir Lanon by Anna"), art with the read-only stats and
 * the class next to it, Health and Focus counters with a numbered track, Rest and the
 * equipment button (#9). The ability is behind the spell button on the top edge. Every
 * button is one undo step. Value changes are announced by `HeroArea`, which knows the
 * hero's name.
 */
export function HeroPanel({ hero }: { hero: HeroState }) {
  const apply = useGameStore((s) => s.apply)
  const view = heroView(hero)
  const down = isUnconscious(hero)
  const titleId = useId()
  const stateId = useId()
  const tone = SEAT_TONES[hero.seat] ?? 'red'

  return (
    <Panel
      aria-labelledby={titleId}
      aria-describedby={down ? stateId : undefined}
      title={
        <h3 id={titleId} className="truncate">
          {hero.playerName
            ? m.hero_banner_by({ name: view.name, player: hero.playerName })
            : view.name}
        </h3>
      }
      titleTone={tone}
      action={
        view.ability && (
          <SpellButton
            label={m.hero_ability_open({ name: view.name, ability: localized(view.ability.name) })}
            title={view.name}
            tone={tone}
          >
            <HeroAbilityDetails ability={view.ability} />
          </SpellButton>
        )
      }
      data-unconscious={down || undefined}
      className={cn(
        'h-full gap-3 p-3 pt-8 transition-shadow motion-reduce:transition-none',
        down && 'shadow-[0_0_0_4px_var(--health-dark),0_0_24px_rgb(0_0_0/0.6)]',
      )}
    >
      <div className="@container flex flex-col gap-2.5">
        {/* Fixed height: falling unconscious must not move the buttons under a finger. */}
        <div className="flex min-h-14 items-center gap-3">
          <div className="relative size-14 shrink-0">
            <ArtSlot
              name={`hero-${view.artId}`}
              className={cn(
                'size-full rounded-[10px_7px_11px_6px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]',
                down && 'opacity-50 grayscale',
              )}
            />
            {down && (
              <SkullIcon className="absolute inset-0 m-auto size-9 drop-shadow-[0_2px_2px_rgb(0_0_0/0.8)]" />
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <HeroStats hero={view} className="leading-tight" />
            <span className="truncate text-sm leading-tight text-ink-muted">{view.title}</span>
            {down && (
              <span
                id={stateId}
                className="inline-flex items-center gap-1 self-start rounded bg-health-dark px-2 font-banner text-sm leading-5 font-bold tracking-wide text-white uppercase"
              >
                <SkullIcon className="size-4" />
                {m.hero_unconscious()}
                <span className="sr-only">. {m.hero_unconscious_hint()}</span>
              </span>
            )}
          </div>
        </div>

        <div className="grid gap-3 @md:grid-cols-2">
          <Counter
            label={m.icon_health()}
            icon={<HeartIcon />}
            tone="health"
            value={hero.health}
            max={hero.maxHealth}
            showTrack
            live={false}
            onChange={(v) => apply((g) => changeHeroHealth(g, hero.seat, step(v, hero.health)))}
          />
          <Counter
            label={m.icon_focus()}
            icon={<FocusIcon />}
            tone="focus"
            value={hero.focus}
            max={hero.maxFocus}
            showTrack
            live={false}
            onChange={(v) => apply((g) => changeHeroFocus(g, hero.seat, step(v, hero.focus)))}
          />
        </div>

        <div className="flex flex-col gap-2 @md:flex-row @md:items-center @md:gap-4">
          <div className="flex gap-2">
            <Button
              variant="wood"
              className="h-auto min-h-tap min-w-0 flex-1 flex-col gap-0 px-2 py-1 @md:min-w-48"
              disabled={!canRest(hero)}
              onClick={() => apply((g) => restHero(g, hero.seat))}
            >
              <span className="font-banner text-xl font-bold tracking-wide uppercase">
                {m.hero_rest()}
              </span>
              <span className="text-sm font-normal">
                {m.hero_rest_gain({ health: REST.health, focus: REST.focus })}
              </span>
            </Button>
            <EquipmentButton hero={hero} />
          </div>
        </div>
      </div>
    </Panel>
  )
}
