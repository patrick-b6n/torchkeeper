import { FocusIcon, HeartIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

export type HeroCardInfo = {
  /** Art slot id part: `hero-<artId>`. */
  artId: string
  name: string
  /** Race and class, e.g. "Human Paladin". */
  title: string
  health: number
  focus: number
}

/** Health and Focus as icon + number pairs; the number is never shown by colour alone. */
export function HeroStatsLine({ health, focus }: { health: number; focus: number }) {
  return (
    <span className="flex items-center gap-3 font-banner text-xl font-bold tabular-nums">
      <span className="flex items-center gap-1 text-health-dark">
        <HeartIcon className="size-6" />
        <span className="sr-only">{m.icon_health()}</span>
        {health}
      </span>
      <span className="flex items-center gap-1 text-focus-dark">
        <FocusIcon className="size-6" />
        <span className="sr-only">{m.icon_focus()}</span>
        {focus}
      </span>
    </span>
  )
}

/**
 * A hero's face on the setup screen: the art slot, name, class, Health and Focus.
 * Plain content; the caller wraps it in a button when it can be tapped.
 */
export function HeroCard({ hero, className }: { hero: HeroCardInfo; className?: string }) {
  return (
    <span className={cn('flex min-w-0 items-center gap-3 text-left', className)}>
      <ArtSlot
        name={`hero-${hero.artId}`}
        className="size-16 shrink-0 rounded-[10px_7px_11px_6px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]"
      />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="font-banner text-xl leading-tight font-bold text-ink">{hero.name}</span>
        <span className="text-sm leading-tight text-ink-muted">{hero.title}</span>
        <HeroStatsLine health={hero.health} focus={hero.focus} />
      </span>
    </span>
  )
}
