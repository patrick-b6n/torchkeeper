import { ChevronDown } from 'lucide-react'
import { useId, useRef, useState } from 'react'

import { DefenseIcon, GoblinIcon, HeartIcon, SkullIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { GOBLIN_HEALTH, goblinBySlot, GOBLINS, type GoblinSlot } from '@/data'
import { addGoblin, killGoblin, nextGoblin, type Game } from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { describeGoblinChanges } from './goblinView'

/**
 * One numbered goblin slot. The row is a button that opens the goblin's behaviour and,
 * while it is in play, **Kill**; so killing takes two taps and can't happen by brushing
 * the list. Number, name and "In play"/"In the pool" are written out, and empty slots are
 * dashed and faded, so the mat colour is never the only signal.
 */
function GoblinSlotRow({
  slot,
  inPlay,
  open,
  playing,
  onToggle,
}: {
  slot: GoblinSlot
  inPlay: boolean
  open: boolean
  playing: boolean
  onToggle: () => void
}) {
  const apply = useGameStore((s) => s.apply)
  const goblin = goblinBySlot(slot)
  const name = localized(goblin.name)
  const detailsId = useId()
  // Kill takes its own button away; the focus goes back to the goblin's row (#18).
  const row = useRef<HTMLButtonElement>(null)
  const color = `var(--goblin-${slot})`

  return (
    <li
      data-in-play={inPlay || undefined}
      className={cn(
        'rounded-[12px_8px_13px_7px] border-2',
        inPlay
          ? 'border-stone-950/70 bg-stone-800 shadow-[inset_0_0_10px_rgb(0_0_0/0.5)]'
          : 'border-dashed border-parchment-300/50 bg-stone-950/40',
      )}
      style={inPlay ? { borderLeftColor: color, borderLeftWidth: 6 } : undefined}
    >
      <button
        ref={row}
        type="button"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={onToggle}
        className="flex min-h-tap w-full cursor-pointer items-center gap-3 rounded-[inherit] p-1.5 pr-3 text-left focus-visible:ring-4 focus-visible:ring-torch-300 focus-visible:outline-none"
      >
        <ArtSlot
          name={`goblin-${slot}`}
          className={cn('size-12 shrink-0 rounded-[10px_7px_11px_6px]', !inPlay && 'opacity-45')}
          fallback={
            <div
              className="grid size-full place-items-center rounded-[inherit] bg-stone-950"
              style={{ boxShadow: `inset 0 0 0 3px ${color}` }}
            >
              <GoblinIcon color={color} style={{ width: 34, height: 34 }} />
            </div>
          }
        >
          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 grid size-5 place-items-center rounded-full border border-stone-950 font-banner text-sm leading-none font-bold text-stone-950"
            style={{ backgroundColor: color }}
          >
            {slot}
          </span>
        </ArtSlot>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate font-banner text-lg leading-tight font-bold text-parchment-50">
            {slot}. {name}
          </span>
          <span
            className={cn(
              'text-sm leading-tight',
              inPlay ? 'font-semibold text-torch-300' : 'text-parchment-300',
            )}
          >
            <span className="sr-only">, </span>
            {inPlay ? m.goblin_state_in_play() : m.goblin_state_pool()}
          </span>
        </span>
        <ChevronDown
          aria-hidden
          className={cn(
            'size-6 shrink-0 text-parchment-300 transition-transform motion-reduce:transition-none',
            open && 'rotate-180',
          )}
        />
      </button>
      {open && (
        <div id={detailsId} className="flex flex-col gap-2 px-3 pt-1 pb-3 text-parchment-100">
          <ul
            aria-label={m.hero_stats()}
            className="flex items-center gap-x-3 font-banner text-xl font-bold tabular-nums"
          >
            <li className="flex items-center gap-0.5">
              <HeartIcon className="size-5" />
              <span className="sr-only">{m.icon_health()}</span>
              {GOBLIN_HEALTH}
            </li>
            <li className="flex items-center gap-0.5">
              <DefenseIcon className="size-5" />
              <span className="sr-only">{m.icon_defense()}</span>
              {goblin.defense}
            </li>
          </ul>
          <p className="text-base leading-snug">
            <span className="font-semibold">{m.goblin_behaviour()}:</span>{' '}
            {localized(goblin.behaviour)}
          </p>
          {inPlay && (
            <Button
              variant="destructive"
              className="self-end"
              disabled={!playing}
              aria-label={m.goblin_kill_label({ slot, name })}
              onClick={() => {
                apply((g) => killGoblin(g, slot))
                row.current?.focus()
              }}
            >
              <SkullIcon aria-hidden className="size-6" />
              {m.goblin_kill()}
            </Button>
          )}
        </div>
      )}
    </li>
  )
}

/** Says what changed (also after Undo) in one polite live region. Nothing is said on load. */
function useGoblinAnnouncement(game: Game): string {
  const [seen, setSeen] = useState(game)
  const [message, setMessage] = useState('')
  if (seen !== game) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen(game)
    if (seen.id !== game.id) setMessage('')
    else if (seen.goblins !== game.goblins) {
      const text = describeGoblinChanges(seen, game)
      if (text) setMessage(text)
    }
  }
  return message
}

/**
 * The goblins (#12): the 4 numbered slots in the mat colours, the number in play written
 * large (Pokey's and Stabby's damage depends on it), and "Add goblin", which brings in the
 * lowest free number. With all 4 in play the button says that another goblin loses the
 * game; it still adds (as the rules say), and Undo takes it back. Every button is one undo
 * step.
 */
export function GoblinPanel({ game }: { game: Game }) {
  const apply = useGameStore((s) => s.apply)
  const message = useGoblinAnnouncement(game)
  const [open, setOpen] = useState<ReadonlySet<GoblinSlot>>(new Set())
  const headingId = useId()
  const hintId = useId()
  const playing = game.status === 'playing'
  const count = game.goblins.length
  const next = nextGoblin(game)
  const pokey = localized(goblinBySlot(2).name)
  const stabby = localized(goblinBySlot(4).name)

  const toggle = (slot: GoblinSlot) =>
    setOpen((current) => {
      const updated = new Set(current)
      if (updated.has(slot)) updated.delete(slot)
      else updated.add(slot)
      return updated
    })

  return (
    <Panel
      variant="stone"
      aria-labelledby={headingId}
      title={<h3 id={headingId}>{m.goblin_title()}</h3>}
      titleTone="green"
      className="gap-3 p-3 pt-9 sm:p-4 sm:pt-9"
    >
      <div className="flex items-center gap-3">
        <GoblinIcon aria-hidden className="size-12 shrink-0" />
        <p className="flex items-baseline gap-2 text-parchment-50">
          <span className="font-banner text-5xl leading-none font-bold tabular-nums">{count}</span>
          <span className="font-banner text-xl font-bold">{m.goblin_in_play_label({ count })}</span>
        </p>
      </div>
      <p className="text-sm text-parchment-300">{m.goblin_count_hint({ pokey, stabby })}</p>

      <Button
        size="lg"
        variant={next === null ? 'destructive' : 'default'}
        className="w-full whitespace-normal"
        disabled={!playing}
        aria-describedby={next === null ? hintId : undefined}
        onClick={() => apply((g) => addGoblin(g, { now: Date.now() }))}
      >
        <GoblinIcon aria-hidden color={next ? `var(--goblin-${next})` : undefined} />
        {next === null ? m.goblin_add_defeat() : m.alert_goblin_add({ slot: next })}
      </Button>
      {next === null && playing && (
        <p id={hintId} className="text-sm font-semibold text-parchment-50">
          {m.goblin_full_warning()}
        </p>
      )}

      <ol className="flex flex-col gap-2">
        {GOBLINS.map(({ slot }) => (
          <GoblinSlotRow
            key={slot}
            slot={slot}
            inPlay={game.goblins.includes(slot)}
            open={open.has(slot)}
            playing={playing}
            onToggle={() => toggle(slot)}
          />
        ))}
      </ol>
      <p className="text-sm text-parchment-300">{m.goblin_kill_hint()}</p>
      <p className="text-sm text-parchment-300">
        {m.goblin_kills({ count: game.stats.goblinsKilled })}
      </p>

      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </Panel>
  )
}
