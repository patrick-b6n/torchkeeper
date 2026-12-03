import { DefenseIcon, HeartIcon, SpeedIcon } from '@/components/icons/icons'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

/**
 * Speed, Defense and (when given) Health as icon + number, in that order on every card
 * (hero, minion, goblin, boss), each with a hidden label (colour is never the signal).
 */
export function MinionStats({
  defense,
  speed,
  health,
  className,
}: {
  defense: number
  speed: number
  health?: number
  className?: string
}) {
  return (
    <ul
      aria-label={m.hero_stats()}
      className={cn(
        'flex items-center gap-x-2.5 font-banner text-xl font-bold text-ink tabular-nums',
        className,
      )}
    >
      <li className="flex items-center gap-0.5">
        <SpeedIcon className="size-5" />
        <span className="sr-only">{m.icon_speed()}</span>
        {speed}
      </li>
      <li className="flex items-center gap-0.5">
        <DefenseIcon className="size-5" />
        <span className="sr-only">{m.icon_defense()}</span>
        {defense}
      </li>
      {health !== undefined && (
        <li className="flex items-center gap-0.5">
          <HeartIcon className="size-5" />
          <span className="sr-only">{m.icon_health()}</span>
          {health}
        </li>
      )}
    </ul>
  )
}
