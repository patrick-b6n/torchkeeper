import { Dialog } from 'radix-ui'
import { useState, type Ref } from 'react'

import { ArtSlot } from '@/components/theme/ArtSlot'
import { Banner } from '@/components/theme/Banner'
import { CloseButton } from '@/components/theme/CloseButton'
import { Button } from '@/components/ui/button'
import { MINIONS } from '@/data'
import { addMinion, minionsInPlay, type Game } from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { MinionStats } from './MinionStats'

const TILE_BUTTON =
  'flex min-h-tap w-full cursor-pointer gap-3 rounded-[12px_8px_13px_7px] border-2 border-wood-900/50 bg-parchment-50/60 p-2.5 text-left text-ink shadow-[0_2px_0_rgb(0_0_0/0.2)] transition-[filter,transform] hover:brightness-105 active:translate-y-px'

/**
 * "Minion appears": a dialog with the 8 base minions (sorted by name in the current
 * language). Picking one adds it at the right end as one undo
 * step and closes the dialog. Types already in play are marked but can still be picked:
 * the app tracks the table, it doesn't referee it.
 */
export function MinionPicker({
  game,
  triggerRef,
}: {
  game: Game
  triggerRef?: Ref<HTMLButtonElement>
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button ref={triggerRef} size="lg" className="px-5">
          <span aria-hidden="true" className="text-2xl leading-none">
            +
          </span>
          {m.minion_appears()}
        </Button>
      </Dialog.Trigger>
      {open && <PickerContent game={game} onDone={() => setOpen(false)} />}
    </Dialog.Root>
  )
}

function PickerContent({ game, onDone }: { game: Game; onDone: () => void }) {
  const apply = useGameStore((s) => s.apply)
  const inPlay = new Set(minionsInPlay(game).map((x) => x.minionId))
  const minions = MINIONS.toSorted((a, b) => localized(a.name).localeCompare(localized(b.name)))

  const add = (minionId: string) => {
    apply((g) => addMinion(g, { minionId }))
    onDone()
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <Dialog.Content
        aria-describedby={undefined}
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[min(calc(100vw-1.5rem),48rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b-2 border-wood-900/30 p-3">
          <Banner tone="red" className="min-w-0 text-xl">
            <Dialog.Title asChild>
              <span className="min-w-0 break-words">{m.minion_pick_title()}</span>
            </Dialog.Title>
          </Banner>
          <Dialog.Close asChild>
            <CloseButton label={m.equip_close()} />
          </Dialog.Close>
        </div>
        <div className="overflow-y-auto overscroll-contain p-3 sm:p-4">
          <ul className="grid gap-2 sm:grid-cols-2">
            {minions.map((minion) => (
              <li key={minion.id} className="min-w-0">
                <button type="button" className={TILE_BUTTON} onClick={() => add(minion.id)}>
                  <ArtSlot
                    name={`minion-${minion.id}`}
                    className="size-14 shrink-0 rounded-[10px_7px_11px_6px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]"
                  />
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-banner text-xl leading-tight font-bold">
                        {localized(minion.name)}
                      </span>
                      {inPlay.has(minion.id) && (
                        <span className="inline-flex items-center rounded bg-stone-700 px-2 py-0.5 font-banner text-sm leading-tight font-bold tracking-wide text-parchment-50 uppercase">
                          {m.minion_in_play()}
                        </span>
                      )}
                    </span>
                    <MinionStats
                      health={minion.health}
                      defense={minion.defense}
                      speed={minion.speed}
                      className="text-lg"
                    />
                    <span className="text-sm leading-snug">{localized(minion.enemyAction)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  )
}
