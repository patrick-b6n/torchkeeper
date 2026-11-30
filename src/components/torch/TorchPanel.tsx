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

const MOVES: readonly { move: TorchMove; label: () => string }[] = [
  { move: 'endTurn', label: m.torch_end_turn },
  { move: 'explore', label: m.torch_explore },
  { move: 'torchDie', label: m.torch_die },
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
  const hint = !playing ? m.torch_game_over() : game.heroCount === 2 ? m.torch_solo_hint() : null

  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-3 rounded-[16px_11px_18px_10px/12px_17px_10px_16px] tk-stone p-3 lg:flex-row lg:items-center lg:gap-4 lg:p-1.5 lg:pl-2.5',
        className,
      )}
    >
      <h2 id={titleId} className="sr-only">
        {m.torch_title()}
      </h2>
      <TorchTrack
        layout={layout}
        torch={game.torch}
        heroCount={game.heroCount}
        className="w-full max-w-[24rem] self-center lg:w-[19rem]"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {MOVES.map(({ move: kind, label }) => (
            <Button
              key={kind}
              variant={kind === 'endTurn' ? 'default' : 'secondary'}
              disabled={!playing}
              aria-describedby={hint ? hintId : undefined}
              className={cn(
                'min-w-0 gap-1.5 px-2.5 sm:px-4',
                kind === 'endTurn' && 'col-span-2 sm:flex-1',
              )}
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

        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <p className="mr-auto flex items-center gap-2 text-parchment-100">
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
        </div>
      </div>

      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </section>
  )
}
