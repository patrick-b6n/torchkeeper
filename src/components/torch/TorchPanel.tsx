import { useId, useState } from 'react'

import { SkullIcon } from '@/components/icons/icons'
import { Button } from '@/components/ui/button'
import {
  activeTorchLayout,
  moveTorch,
  nudgeTorch,
  skullSpace,
  startSpace,
  stepsToSkull,
  type Game,
  type TorchMove,
} from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { TorchTrack } from './TorchTrack'

/** End turn last: it is the main move and sits on the right. */
const MOVES: readonly { move: TorchMove; label: () => string }[] = [
  { move: 'explore', label: m.torch_explore },
  { move: 'torchDie', label: m.torch_die },
  { move: 'endTurn', label: m.torch_end_turn },
]

/** Announces the steps left whenever the torch moves (also after Undo), but not on load. */
function useTorchAnnouncement(game: Game, left: number): string {
  const [seen, setSeen] = useState({ id: game.id, torch: game.torch, act: game.act })
  const [message, setMessage] = useState('')
  if (seen.id !== game.id || seen.torch !== game.torch || seen.act !== game.act) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen({ id: game.id, torch: game.torch, act: game.act })
    setMessage(seen.id === game.id ? m.torch_announce({ count: left }) : '')
  }
  return message
}

/**
 * The torch strip (#10): the track, steps left to the skull, the three moves that fire
 * events (End turn, Explore, Torch die) and the manual fix (±1, no events). Every button
 * is one undo step.
 */
export function TorchPanel({ game, className }: { game: Game; className?: string }) {
  const apply = useGameStore((s) => s.apply)
  const layout = activeTorchLayout(game.act)
  const left = stepsToSkull(layout, game.torch)
  const playing = game.status === 'playing'
  const atTop = game.torch <= startSpace(layout, game.heroCount)
  const atSkull = game.torch >= skullSpace(layout)
  const message = useTorchAnnouncement(game, left)
  const titleId = useId()
  const hintId = useId()

  const move = (kind: TorchMove) => apply((g) => moveTorch(g, kind, { now: Date.now() }))
  const hint = playing && game.heroCount === 2 ? m.torch_solo_hint() : null

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-2 rounded-[16px_11px_18px_10px/12px_17px_10px_16px] tk-stone p-3 lg:px-3 lg:pt-1.5 lg:pb-2.5',
        className,
      )}
    >
      <h2 id={titleId} className="sr-only">
        {m.torch_title()}
      </h2>
      <TorchTrack layout={layout} torch={game.torch} heroCount={game.heroCount} />

      {/* Steps and the manual fix on the left, the moves on the right with End turn last. */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <p className="flex items-center gap-2 text-parchment-100">
          <SkullIcon aria-hidden className="size-8" />
          <span
            aria-hidden
            className="font-display text-3xl leading-none font-black text-torch-300"
          >
            {left}
          </span>
          <span className="flex flex-col leading-tight">
            <span aria-hidden className="font-semibold">
              {m.torch_steps_left()}
            </span>
            <span className="sr-only">{m.torch_steps_left_sr({ count: left })}</span>
            <span className="text-sm text-parchment-300/80">{localized(layout.name)}</span>
            {hint && (
              <span id={hintId} className="text-xs text-parchment-300">
                {hint}
              </span>
            )}
          </span>
        </p>
        <fieldset className="flex items-center gap-2 text-parchment-100">
          <legend className="sr-only">{m.torch_fix_hint()}</legend>
          <span aria-hidden className="text-sm font-semibold uppercase">
            {m.torch_fix()}
          </span>
          <Button
            variant="outline"
            size="icon"
            disabled={!playing || atSkull}
            aria-label={m.torch_fix_down()}
            onClick={() => apply((g) => nudgeTorch(g, -1))}
          >
            −1
          </Button>
          <Button
            variant="outline"
            size="icon"
            disabled={!playing || atTop}
            aria-label={m.torch_fix_up()}
            onClick={() => apply((g) => nudgeTorch(g, 1))}
          >
            +1
          </Button>
        </fieldset>
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {MOVES.map(({ move: kind, label }) => (
            <Button
              key={kind}
              variant={kind === 'endTurn' ? 'default' : 'secondary'}
              disabled={!playing}
              aria-describedby={hint ? hintId : undefined}
              className="min-w-0 gap-1.5 px-4"
              onClick={() => move(kind)}
            >
              <span className="truncate">{label()}</span>
              <span
                aria-hidden
                className="rounded bg-stone-950/35 px-1.5 font-sans text-sm normal-case"
              >
                −1
              </span>
            </Button>
          ))}
        </div>
      </div>

      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </section>
  )
}
