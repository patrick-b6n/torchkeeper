import type { ReactNode } from 'react'

import { FocusIcon, HeartIcon, SkullIcon } from '@/components/icons/icons'
import type { FinishedGame } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import {
  bossName,
  causeLabel,
  finishedHeroName,
  formatPlayTime,
  formatTorchClosest,
  resultLabel,
} from './endView'

function Stat({
  label,
  wide = false,
  children,
}: {
  label: string
  /** Spans two columns, for longer values. */
  wide?: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-md border-2 border-wood-900/25 bg-parchment-50/40 px-3 py-2',
        wide && 'col-span-2',
      )}
    >
      <dt className="text-sm font-semibold text-ink-muted">{label}</dt>
      <dd className="text-lg font-bold text-ink">{children}</dd>
    </div>
  )
}

/**
 * A finished game's stats (#14): result and cause, heroes and boss, play time, turns, how
 * close the torch came to the skull, kills, and a per-hero table. Used by the end screen
 * and by each entry on the History screen.
 */
export function GameSummary({
  entry,
  showResult = true,
  className,
}: {
  entry: FinishedGame
  /** The end screen already shows the result in its title. */
  showResult?: boolean
  className?: string
}) {
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {showResult && (
          <Stat label={m.end_stat_result()} wide>
            {resultLabel(entry)} · {causeLabel(entry)}
          </Stat>
        )}
        <Stat label={m.end_stat_heroes()} wide>
          {entry.heroes.map((h) => finishedHeroName(h)).join(', ')}
        </Stat>
        <Stat label={m.end_stat_boss()}>{bossName(entry.bossId) ?? m.end_boss_none()}</Stat>
        <Stat label={m.end_stat_play_time()}>{formatPlayTime(entry)}</Stat>
        <Stat label={m.end_stat_turns()}>{entry.turns}</Stat>
        <Stat label={m.end_stat_torch()}>{formatTorchClosest(entry.closestToSkull)}</Stat>
        <Stat label={m.end_stat_minions()}>{entry.minionsKilled}</Stat>
        <Stat label={m.end_stat_goblins()}>{entry.goblinsKilled}</Stat>
      </dl>
      <table className="w-full table-fixed border-collapse text-left text-ink">
        <caption className="sr-only">{m.end_heroes_caption()}</caption>
        <thead>
          <tr className="border-b-2 border-wood-900/40 text-sm text-ink-muted">
            <th scope="col" className="w-[40%] py-1 pr-2 font-semibold">
              {m.end_col_hero()}
            </th>
            <th scope="col" className="py-1 text-center font-semibold">
              <span className="flex flex-col items-center gap-0.5 leading-tight">
                <HeartIcon aria-hidden className="size-5" />
                {m.end_col_damage()}
              </span>
            </th>
            <th scope="col" className="py-1 text-center font-semibold">
              <span className="flex flex-col items-center gap-0.5 leading-tight">
                <FocusIcon aria-hidden className="size-5" />
                {m.end_col_focus()}
              </span>
            </th>
            <th scope="col" className="py-1 text-center font-semibold">
              <span className="flex flex-col items-center gap-0.5 leading-tight">
                <SkullIcon aria-hidden className="size-5" />
                {m.end_col_knockouts()}
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          {entry.heroes.map((hero, i) => (
            <tr key={i} className="border-b border-wood-900/20 last:border-b-0">
              <th scope="row" className="py-2 pr-2 font-bold break-words">
                {finishedHeroName(hero)}
                {hero.playerName && (
                  <span className="block text-sm font-normal text-ink-muted">
                    {m.end_player({ name: hero.playerName })}
                  </span>
                )}
              </th>
              <td className="py-2 text-center text-xl font-bold tabular-nums">
                {hero.damageTaken}
              </td>
              <td className="py-2 text-center text-xl font-bold tabular-nums">{hero.focusSpent}</td>
              <td className="py-2 text-center text-xl font-bold tabular-nums">{hero.knockouts}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
