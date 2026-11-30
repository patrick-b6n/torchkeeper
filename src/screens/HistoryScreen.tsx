import { ChevronDown, Trash2, Trophy } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import {
  bossName,
  causeLabel,
  finishedHeroName,
  formatDateTime,
  formatPercent,
  formatPlayTime,
  resultLabel,
} from '@/components/end/endView'
import { GameSummary } from '@/components/end/GameSummary'
import { SkullIcon } from '@/components/icons/icons'
import { ConfirmDialog } from '@/components/theme/ConfirmDialog'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { historyTotals, type FinishedGame } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useHistoryStore, usePastGames } from '@/store/history'

import { SCREEN_LABELS } from './screens'

function Total({
  label,
  className,
  children,
}: {
  label: string
  className?: string
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'flex min-w-0 flex-col rounded-md border-2 border-wood-900/25 bg-parchment-50/40 px-3 py-2',
        className,
      )}
    >
      <dt className="text-sm font-semibold text-ink-muted">{label}</dt>
      <dd className="text-lg font-bold text-ink">{children}</dd>
    </div>
  )
}

function rateOf(wins: number, played: number): string {
  return m.history_rate_of({ rate: formatPercent(wins / played), wins, played })
}

function Totals({ games }: { games: readonly FinishedGame[] }) {
  const totals = historyTotals(games)
  return (
    <Panel title={<h3>{m.history_totals_title()}</h3>} titleTone="ochre" className="w-full">
      <dl className="grid grid-cols-2 gap-2 lg:grid-cols-3">
        <Total label={m.history_played()}>{totals.played}</Total>
        <Total label={m.history_win_rate()}>{rateOf(totals.wins, totals.played)}</Total>
        <Total label={m.history_most_played()} className="col-span-2 lg:col-span-1">
          {m.history_most_played_value({
            names: totals.mostPlayed.map((r) => finishedHeroName(r.hero)).join(', '),
            count: totals.mostPlayed[0]?.played ?? 0,
          })}
        </Total>
      </dl>
      <h3 className="text-lg font-bold text-ink">{m.history_per_boss()}</h3>
      {totals.perBoss.length === 0 ? (
        <p className="text-ink-muted">{m.history_no_boss()}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-x-6 gap-y-1 sm:grid-cols-2">
          {totals.perBoss.map((r) => (
            <li key={r.bossId} className="flex flex-wrap justify-between gap-x-3 text-ink">
              <span className="font-semibold">{bossName(r.bossId) ?? r.bossId}</span>
              <span className="tabular-nums">{rateOf(r.wins, r.played)}</span>
            </li>
          ))}
        </ul>
      )}
      {totals.lostBeforeLair > 0 && (
        <p className="text-ink-muted">
          {m.history_lost_before_lair({ count: totals.lostBeforeLair })}
        </p>
      )}
    </Panel>
  )
}

/** One past game: a summary row that opens to the full stats. */
function PastGame({ entry }: { entry: FinishedGame }) {
  const victory = entry.result === 'victory'
  const boss = bossName(entry.bossId)
  return (
    <li>
      <details className="group rounded-md border-2 border-wood-900/30 bg-parchment-50/40">
        <summary className="flex min-h-tap cursor-pointer list-none items-center gap-3 px-3 py-2 [&::-webkit-details-marker]:hidden">
          <span
            aria-hidden
            className={cn(
              'flex size-10 shrink-0 items-center justify-center rounded-full border-2',
              victory
                ? 'border-torch-700 bg-stone-950 text-torch-300'
                : 'border-stone-700 bg-stone-700 text-parchment-100',
            )}
          >
            {victory ? <Trophy className="size-6" /> : <SkullIcon className="size-6" />}
          </span>
          <span className="flex min-w-0 flex-1 flex-col text-ink">
            <span className="font-bold">
              {resultLabel(entry)} · {causeLabel(entry)}
            </span>
            <span className="text-sm text-ink-muted">
              {formatDateTime(entry.endedAt)} · {formatPlayTime(entry)}
              {boss && ` · ${boss}`}
            </span>
            <span className="truncate text-sm">
              {entry.heroes.map((h) => finishedHeroName(h)).join(', ')}
            </span>
          </span>
          <span className="sr-only">{m.history_details()}</span>
          <ChevronDown
            aria-hidden
            className="size-6 shrink-0 text-ink-muted transition-transform group-open:rotate-180"
          />
        </summary>
        <GameSummary entry={entry} className="border-t-2 border-wood-900/20 p-3" />
      </details>
    </li>
  )
}

/**
 * Finished games and their totals (#14). Saved under their own localStorage key, so New
 * game and undo never touch them; only Clear history does, after a confirmation.
 */
export function HistoryScreen() {
  const games = usePastGames()
  const clear = useHistoryStore((s) => s.clear)
  const [confirm, setConfirm] = useState(false)
  const [announcement, setAnnouncement] = useState('')

  return (
    <div className="flex flex-1 flex-col items-center gap-6 px-3 pt-8 pb-8 lg:px-4">
      <div className="flex w-full max-w-4xl flex-col gap-6">
        <h2 id="screen-title" className="font-banner text-3xl font-bold text-torch-300 uppercase">
          {SCREEN_LABELS.history()}
        </h2>
        {games.length > 0 && <Totals games={games} />}
        <Panel title={<h3>{m.history_games_title()}</h3>} className="w-full">
          {games.length === 0 ? (
            <p className="text-ink">{m.history_empty()}</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {games.map((entry) => (
                <PastGame key={entry.id} entry={entry} />
              ))}
            </ul>
          )}
        </Panel>
        {games.length > 0 && (
          <Button variant="destructive" className="self-start" onClick={() => setConfirm(true)}>
            <Trash2 aria-hidden />
            {m.history_clear()}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={m.history_clear_confirm_title()}
        confirmLabel={m.history_clear_confirm_action()}
        tone="destructive"
        onConfirm={() => {
          clear()
          setAnnouncement(m.history_cleared())
        }}
      >
        {m.history_clear_confirm_body()}
      </ConfirmDialog>
      <output aria-live="polite" className="sr-only">
        {announcement}
      </output>
    </div>
  )
}
