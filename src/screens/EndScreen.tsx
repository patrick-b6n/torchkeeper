import { History, Trophy, Undo2 } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'

import { causeSentence, resultLabel } from '@/components/end/endView'
import { GameSummary } from '@/components/end/GameSummary'
import { SkullIcon } from '@/components/icons/icons'
import { Banner } from '@/components/theme/Banner'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { summarizeGame } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { undo, useCanUndo, useGame, useGameStore } from '@/store/game'
import { useActivePlayTime } from '@/store/playClock'
import { useUiStore } from '@/store/ui'

import { SCREEN_LABELS } from './screens'

/** The end screen with no finished game: nothing has ended yet, or the game is still running. */
function NoResult({ running }: { running: boolean }) {
  const setView = useUiStore((s) => s.setView)
  return (
    <div className="flex flex-1 flex-col p-4 pt-8">
      <Panel aria-labelledby="screen-title" className="mx-auto w-full max-w-3xl gap-4 p-6">
        <h2 id="screen-title" className="text-2xl font-bold text-ink">
          {SCREEN_LABELS.end()}
        </h2>
        <p className="text-ink">{running ? m.end_running() : m.end_none()}</p>
        <div className="flex flex-wrap gap-3">
          {running && (
            <Button variant="wood" onClick={() => setView('game')}>
              {m.end_back_to_game()}
            </Button>
          )}
          <Button variant="wood" onClick={() => setView('history')}>
            <History aria-hidden />
            {m.end_open_history()}
          </Button>
        </div>
      </Panel>
    </div>
  )
}

/**
 * The result of a finished game (#14): a full-screen Victory or Defeat, Undo (back into
 * the game, for a mis-tap) and New game, then this game's stats. The game itself stays
 * saved until New game, so a reload lands here again and Undo still works.
 */
export function EndScreen() {
  const game = useGame()
  const setView = useUiStore((s) => s.setView)
  const clearGame = useGameStore((s) => s.clearGame)
  const canUndo = useCanUndo()
  const stepsId = useId()
  const headingRef = useRef<HTMLHeadingElement>(null)
  const activeMs = useActivePlayTime(game?.id)
  const entry = game ? summarizeGame(game, activeMs) : null

  // Arriving here is a big change of context: put screen-reader and keyboard focus on the result.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  if (!game || !entry) return <NoResult running={game !== null} />

  const victory = entry.result === 'victory'

  return (
    <div className="flex flex-1 flex-col items-center gap-6 px-3 pt-8 pb-8 lg:px-4">
      <Panel
        aria-labelledby="screen-title"
        framed
        className="w-full max-w-3xl"
        variant={victory ? 'parchment' : 'stone'}
      >
        <div className="flex flex-col items-center gap-4 px-2 pt-6 pb-2 text-center">
          <Banner
            tone={victory ? 'ochre' : 'stone'}
            as="h2"
            className="min-h-14 px-10 text-4xl sm:text-5xl"
          >
            <span id="screen-title" ref={headingRef} tabIndex={-1} className="outline-none">
              {resultLabel(entry)}
            </span>
          </Banner>
          <div
            aria-hidden
            className={cn(
              'flex size-28 items-center justify-center rounded-full border-4 motion-safe:animate-flicker',
              victory
                ? 'border-torch-500 bg-stone-950/80 text-torch-300 shadow-[0_0_40px_var(--torch-500)]'
                : 'border-stone-700 bg-stone-950/80 text-parchment-100 shadow-[0_0_30px_rgb(0_0_0/0.8)]',
            )}
          >
            {victory ? <Trophy className="size-16" /> : <SkullIcon className="size-16" />}
          </div>
          <p
            className={cn(
              'max-w-xl text-xl font-semibold',
              victory ? 'text-ink' : 'text-parchment-100',
            )}
          >
            {causeSentence(entry)}
          </p>
          <div className="flex w-full max-w-xl flex-col gap-3 sm:flex-row">
            <Button
              variant="secondary"
              size="lg"
              className="flex-1"
              disabled={!canUndo}
              onClick={undo}
              aria-describedby={stepsId}
            >
              <Undo2 aria-hidden />
              {m.game_undo()}
            </Button>
            <Button
              size="lg"
              className="flex-1"
              onClick={() => {
                clearGame()
                setView('setup')
              }}
            >
              {m.game_new()}
            </Button>
          </div>
          <p
            id={stepsId}
            className={cn('text-base', victory ? 'text-ink-muted' : 'text-parchment-300')}
          >
            {m.end_undo_hint()}
          </p>
        </div>
      </Panel>

      <Panel title={<h3>{m.end_stats_title()}</h3>} titleTone="red" className="w-full max-w-3xl">
        <GameSummary entry={entry} showResult={false} />
      </Panel>

      <Button variant="outline" onClick={() => setView('history')}>
        <History aria-hidden />
        {m.end_open_history()}
      </Button>
    </div>
  )
}
