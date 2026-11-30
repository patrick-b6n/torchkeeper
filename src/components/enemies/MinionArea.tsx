import { useId, useRef, useState } from 'react'

import { HeartIcon, SkullIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Counter } from '@/components/theme/Counter'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import {
  changeMinionHealth,
  minionsInPlay,
  removeMinion,
  type Game,
  type MinionState,
} from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { MinionPicker } from './MinionPicker'
import { MinionStats } from './MinionStats'
import { describeMinionChanges, minionView } from './minionView'

const step = (next: number, current: number): 1 | -1 => (next > current ? 1 : -1)

/**
 * One minion on the table: its place from the left (the Enemy Action order), art, Defense
 * and Speed, a Health counter and its enemy action. At 0 Health it stays in place as
 * "Defeated" with the counter's space kept, so nothing moves under a finger; its card can
 * then be removed.
 */
function MinionCard({
  minion,
  position,
  onRemoved,
}: {
  minion: MinionState
  position: number | null
  /** Called after "Remove card", which takes its own button away: move the focus on. */
  onRemoved: () => void
}) {
  const apply = useGameStore((s) => s.apply)
  const view = minionView(minion)
  const titleId = useId()
  const stateId = useId()
  const hintId = useId()
  // The killing −1 disappears with the counter: hand the focus to "Remove card" (#18).
  const focusRemove = useRef(false)

  return (
    <Panel
      aria-labelledby={titleId}
      aria-describedby={minion.killed ? `${stateId} ${hintId}` : undefined}
      data-killed={minion.killed || undefined}
      title={
        <h4 id={titleId} className="truncate">
          {view.name}
        </h4>
      }
      titleTone="stone"
      className={cn('h-full gap-2.5 p-3 pt-8', minion.killed && 'opacity-90')}
    >
      <div className="flex h-14 items-center gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-wood-900 bg-stone-800 font-banner text-2xl font-bold text-parchment-50 tabular-nums"
          title={position === null ? undefined : m.minion_position({ position })}
        >
          <span aria-hidden="true">{position ?? '–'}</span>
          {position !== null && <span className="sr-only">{m.minion_position({ position })}</span>}
        </span>
        <div className="relative size-14 shrink-0">
          <ArtSlot
            name={`minion-${view.artId}`}
            className={cn(
              'size-full rounded-[10px_7px_11px_6px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]',
              minion.killed && 'opacity-40 grayscale',
            )}
          />
          {minion.killed && (
            <SkullIcon className="absolute inset-0 m-auto size-9 drop-shadow-[0_2px_2px_rgb(0_0_0/0.8)]" />
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          {view.custom && (
            <span className="truncate text-sm leading-tight text-ink-muted">
              {m.minion_custom_label()}
            </span>
          )}
          <MinionStats defense={view.defense} speed={view.speed} />
        </div>
      </div>

      {/* Same height in both states, so the action text and the next cards don't move. */}
      <div className="flex min-h-25 flex-col justify-end">
        {minion.killed ? (
          <div className="flex flex-col gap-1.5">
            {/* The Remove button sits on the right, away from where −1 was. */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                id={stateId}
                className="inline-flex items-center gap-1 rounded bg-stone-800 px-2 font-banner text-lg leading-7 font-bold tracking-wide text-parchment-50 uppercase"
              >
                <SkullIcon className="size-5" />
                {m.minion_defeated()}
                <span className="sr-only">. </span>
              </span>
              <Button
                variant="wood"
                className="ml-auto shrink-0 px-3"
                aria-label={m.minion_remove_label({ name: view.name })}
                ref={(el) => {
                  if (el && focusRemove.current) {
                    focusRemove.current = false
                    el.focus()
                  }
                }}
                onClick={() => {
                  apply((g) => removeMinion(g, minion.uid))
                  onRemoved()
                }}
              >
                {m.minion_remove()}
              </Button>
            </div>
            <span id={hintId} className="text-sm leading-snug text-ink-muted">
              {m.minion_defeated_hint()}
            </span>
          </div>
        ) : (
          <Counter
            label={m.icon_health()}
            icon={<HeartIcon />}
            tone="health"
            value={minion.health}
            max={minion.maxHealth}
            live={false}
            onChange={(v) => {
              focusRemove.current = v === 0
              apply((g) => changeMinionHealth(g, minion.uid, step(v, minion.health)))
            }}
          />
        )}
      </div>

      <p className={cn('text-base leading-snug text-ink', minion.killed && 'text-ink-muted')}>
        <span className="font-semibold">{m.minion_action()}:</span> {view.action}
      </p>
    </Panel>
  )
}

/**
 * Says what just changed (also after Undo) in one polite live region, e.g. "Ogre: Health
 * 5 of 6." or "Ogre defeated. Torch +6. Lair 2 of 3.". Nothing is said on load.
 */
function useMinionAnnouncement(game: Game): string {
  const [seen, setSeen] = useState(game)
  const [message, setMessage] = useState('')
  if (seen !== game) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen(game)
    if (seen.id !== game.id) setMessage('')
    else if (seen.minions !== game.minions) {
      const text = describeMinionChanges(seen, game)
      if (text) setMessage(text)
    }
  }
  return message
}

/**
 * The minions in play (#11), left to right in order of appearance, which is the order the
 * Enemy Action alert uses; the badge numbers the ones still in play. "Minion appears" opens the picker. Every button is one undo
 * step; a kill (torch +6, Lair slot, kill count) is one step too.
 */
export function MinionArea({ game }: { game: Game }) {
  const message = useMinionAnnouncement(game)
  const headingId = useId()
  const appears = useRef<HTMLButtonElement>(null)
  const positions = new Map(minionsInPlay(game).map((x, i) => [x.uid, i + 1]))

  return (
    <Panel
      variant="stone"
      aria-labelledby={headingId}
      title={<h3 id={headingId}>{m.minion_title()}</h3>}
      titleTone="red"
      className="gap-4 p-3 pt-9 sm:p-4 sm:pt-9"
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <MinionPicker game={game} triggerRef={appears} />
        <p className="min-w-0 flex-1 basis-60 text-sm text-parchment-300">{m.minion_kill_rule()}</p>
      </div>
      {game.minions.length === 0 ? (
        <p className="text-parchment-100">{m.minion_none()}</p>
      ) : (
        <div className="@container">
          <ul className="grid gap-x-3 gap-y-6 pt-2 @xl:grid-cols-2 @4xl:grid-cols-3">
            {game.minions.map((minion) => (
              <li key={minion.uid} className="min-w-0">
                <MinionCard
                  minion={minion}
                  position={positions.get(minion.uid) ?? null}
                  onRemoved={() => appears.current?.focus()}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </Panel>
  )
}
