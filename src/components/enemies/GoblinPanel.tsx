import { Dialog } from 'radix-ui'
import { useId, useRef, useState, type Ref } from 'react'

import { DefenseIcon, GoblinIcon, HeartIcon, SkullIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Banner, type BannerTone } from '@/components/theme/Banner'
import { CloseButton } from '@/components/theme/CloseButton'
import { Panel } from '@/components/theme/Panel'
import { SpellButton } from '@/components/theme/SpellButton'
import { Button } from '@/components/ui/button'
import { GOBLINS } from '@/data'
import { addGoblin, killGoblin, nextGoblin, type Game, type GoblinInPlay } from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { describeGoblinChanges, goblinView } from './goblinView'

const TONE: Record<GoblinInPlay['spot'], BannerTone> = {
  1: 'goblin-1',
  2: 'goblin-2',
  3: 'goblin-3',
  4: 'goblin-4',
}

const TILE_BUTTON =
  'flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-[12px_8px_13px_7px] border-2 border-wood-900/50 bg-parchment-50/60 p-2.5 text-left text-ink shadow-[0_2px_0_rgb(0_0_0/0.2)] transition-[filter,transform] hover:brightness-105 active:translate-y-px'

/**
 * The 4 goblin types to pick the drawn card from. The stack has 6 cards, so types repeat:
 * every type can always be picked, and the tiles are neutral (no spot number or colour,
 * those come from the spot the goblin takes). Shared by "Goblin appears" and the Goblin
 * Encounter card.
 */
export function GoblinTypeList({ onPick }: { onPick: (goblinId: string) => void }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {GOBLINS.map((goblin) => (
        <li key={goblin.id} className="min-w-0">
          <button type="button" className={TILE_BUTTON} onClick={() => onPick(goblin.id)}>
            <span className="grid size-12 shrink-0 place-items-center rounded-[10px_7px_11px_6px] bg-stone-950">
              <GoblinIcon aria-hidden style={{ width: 34, height: 34 }} />
            </span>
            <span className="font-banner text-xl leading-tight font-bold">
              {localized(goblin.name)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** "Goblin appears": pick the drawn type; it takes the lowest free spot as one undo step. */
function GoblinPicker({ game, triggerRef }: { game: Game; triggerRef?: Ref<HTMLButtonElement> }) {
  const apply = useGameStore((s) => s.apply)
  const [open, setOpen] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button ref={triggerRef} size="lg" className="px-5" disabled={game.status !== 'playing'}>
          <span aria-hidden="true" className="text-2xl leading-none">
            +
          </span>
          {m.goblin_appears()}
        </Button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[min(calc(100vw-1.5rem),36rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-wood-900/30 p-3 pl-4">
            <Banner tone="green" className="min-w-0 text-xl">
              <Dialog.Title asChild>
                <span className="min-w-0 break-words">{m.goblin_pick_title()}</span>
              </Dialog.Title>
            </Banner>
            <Dialog.Close asChild>
              <CloseButton />
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto overscroll-contain p-3 sm:p-4">
            <GoblinTypeList
              onPick={(goblinId) => {
                apply((g) => addGoblin(g, goblinId, { now: Date.now() }))
                setOpen(false)
              }}
            />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * One goblin on the table, built like a minion card: its spot number and colour, the
 * drawn type's art, Health and Defense, and Kill. The behaviour is behind the spell button.
 */
function GoblinCard({
  goblin,
  playing,
  onKilled,
}: {
  goblin: GoblinInPlay
  playing: boolean
  onKilled: () => void
}) {
  const apply = useGameStore((s) => s.apply)
  const view = goblinView(goblin)
  const titleId = useId()

  return (
    <Panel
      aria-labelledby={titleId}
      title={
        <h4 id={titleId} className="truncate">
          {view.name}
        </h4>
      }
      titleTone={TONE[goblin.spot]}
      action={
        <SpellButton
          label={m.goblin_behaviour_open({ spot: view.spot, name: view.name })}
          title={`${view.spot}. ${view.name}`}
          tone={TONE[goblin.spot]}
        >
          <p>
            <span className="font-semibold">{m.goblin_behaviour()}:</span> {view.behaviour}
          </p>
        </SpellButton>
      }
      className="h-full p-3 pt-8"
    >
      <div className="flex flex-wrap items-center gap-3">
        <span
          className="grid size-10 shrink-0 place-items-center rounded-full border-2 border-stone-950 font-banner text-2xl font-bold text-stone-950 tabular-nums"
          style={{ backgroundColor: view.color }}
        >
          <span aria-hidden="true">{view.spot}</span>
          <span className="sr-only">{m.goblin_spot({ spot: view.spot })}</span>
        </span>
        <ArtSlot
          name={view.artSlot}
          className="size-14 shrink-0 rounded-[10px_7px_11px_6px]"
          fallback={
            <div
              className="grid size-full place-items-center rounded-[inherit] bg-stone-950"
              style={{ boxShadow: `inset 0 0 0 3px ${view.color}` }}
            >
              <GoblinIcon color={view.color} style={{ width: 40, height: 40 }} />
            </div>
          }
        />
        <ul
          aria-label={m.hero_stats()}
          className="flex items-center gap-x-2.5 font-banner text-xl font-bold text-ink tabular-nums"
        >
          <li className="flex items-center gap-0.5">
            <HeartIcon className="size-5" />
            <span className="sr-only">{m.icon_health()}</span>
            {view.health}
          </li>
          <li className="flex items-center gap-0.5">
            <DefenseIcon className="size-5" />
            <span className="sr-only">{m.icon_defense()}</span>
            {view.defense}
          </li>
        </ul>
        <Button
          variant="destructive"
          className="ml-auto px-3.5"
          disabled={!playing}
          aria-label={m.goblin_kill_label({ slot: view.spot, name: view.name })}
          onClick={() => {
            apply((g) => killGoblin(g, goblin.spot))
            onKilled()
          }}
        >
          <SkullIcon aria-hidden className="size-6" />
          {m.goblin_kill()}
        </Button>
      </div>
    </Panel>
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
 * The goblins (#12), shown like the minions: one card per goblin in play, in spot order.
 * "Goblin appears" picks the drawn type (duplicates allowed), which takes the lowest free
 * spot. With all 4 spots taken the button says that another goblin loses the game; it
 * still adds (as the rules say), and Undo takes it back. The number in play is written
 * out (Pokey's and Stabby's damage depends on it). Every button is one undo step.
 */
export function GoblinPanel({ game }: { game: Game }) {
  const apply = useGameStore((s) => s.apply)
  const message = useGoblinAnnouncement(game)
  const headingId = useId()
  const hintId = useId()
  const appears = useRef<HTMLButtonElement>(null)
  const playing = game.status === 'playing'
  const count = game.goblins.length
  const full = nextGoblin(game) === null

  return (
    <Panel
      variant="stone"
      aria-labelledby={headingId}
      title={<h3 id={headingId}>{m.goblin_title()}</h3>}
      titleTone="green"
      className="gap-4 p-3 pt-9 sm:p-4 sm:pt-9"
    >
      {count > 0 && (
        <div className="@container">
          <ul className="grid gap-x-3 gap-y-6 pt-2 @xl:grid-cols-2 @4xl:grid-cols-3">
            {game.goblins.map((goblin) => (
              <li key={goblin.spot} className="min-w-0">
                <GoblinCard
                  goblin={goblin}
                  playing={playing}
                  onKilled={() => appears.current?.focus()}
                />
              </li>
            ))}
          </ul>
        </div>
      )}
      {full && playing && (
        <p id={hintId} className="text-sm font-semibold text-parchment-50">
          {m.goblin_full_warning()}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <p className="mr-auto text-parchment-100">
          <span className="font-banner text-2xl font-bold text-parchment-50 tabular-nums">
            {count}
          </span>{' '}
          {m.goblin_in_play_label({ count })}
          <span aria-hidden="true"> · </span>
          <span className="sr-only">. </span>
          {m.goblin_kills({ count: game.stats.goblinsKilled })}
        </p>
        {full ? (
          <Button
            ref={appears}
            size="lg"
            variant="destructive"
            className="whitespace-normal"
            disabled={!playing}
            aria-describedby={playing ? hintId : undefined}
            // With every spot taken the type doesn't matter: adding any goblin loses the game.
            onClick={() => apply((g) => addGoblin(g, GOBLINS[0]!.id, { now: Date.now() }))}
          >
            <GoblinIcon aria-hidden />
            {m.goblin_add_defeat()}
          </Button>
        ) : (
          <GoblinPicker game={game} triggerRef={appears} />
        )}
      </div>

      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </Panel>
  )
}
