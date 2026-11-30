import { Dialog } from 'radix-ui'
import { useRef } from 'react'

import { AltarIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Banner } from '@/components/theme/Banner'
import { Button } from '@/components/ui/button'
import { BOSSES } from '@/data'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import { MinionStats } from './MinionStats'

const TILE_BUTTON =
  'flex min-h-tap w-full cursor-pointer gap-3 rounded-[12px_8px_13px_7px] border-2 border-wood-900/50 bg-parchment-50/60 p-2.5 text-left text-ink shadow-[0_2px_0_rgb(0_0_0/0.2)] transition-[filter,transform] hover:brightness-105 active:translate-y-px'

/**
 * "Enter the Lair" (#13): the 6 bosses, sorted by name in the current language. Picking
 * one calls `onPick`, which enters the Lair as one undo step. Closing the dialog changes
 * nothing.
 */
export function BossPicker({
  open,
  onOpenChange,
  onPick,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPick: (bossId: string) => void
}) {
  const picked = useRef(false)
  const bosses = BOSSES.toSorted((a, b) => localized(a.name).localeCompare(localized(b.name)))

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[min(calc(100vw-1.5rem),48rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
          // After a pick, focus moves to the boss panel (see EnemyArea), not back to the
          // Lair button, which is gone in Act 2. Closing without a pick returns to it.
          onOpenAutoFocus={() => {
            picked.current = false
          }}
          onCloseAutoFocus={(e) => {
            if (picked.current) e.preventDefault()
          }}
        >
          <div className="flex items-center justify-between gap-2 border-b-2 border-wood-900/30 p-3">
            <Banner tone="purple" className="min-w-0 text-xl">
              <Dialog.Title asChild>
                <span className="min-w-0 break-words">{m.boss_pick_title()}</span>
              </Dialog.Title>
            </Banner>
            <Dialog.Close asChild>
              <Button variant="wood" className="ml-auto">
                {m.equip_close()}
              </Button>
            </Dialog.Close>
          </div>
          <div className="flex flex-col gap-3 overflow-y-auto overscroll-contain p-3 sm:p-4">
            <Dialog.Description className="text-ink">{m.boss_pick_intro()}</Dialog.Description>
            <ul className="grid gap-2 sm:grid-cols-2">
              {bosses.map((boss) => (
                <li key={boss.id} className="min-w-0">
                  <button
                    type="button"
                    className={TILE_BUTTON}
                    onClick={() => {
                      picked.current = true
                      onPick(boss.id)
                    }}
                  >
                    <ArtSlot
                      name={`boss-${boss.id}`}
                      className="size-16 shrink-0 rounded-[10px_7px_11px_6px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]"
                    />
                    <span className="flex min-w-0 flex-col gap-1">
                      <span className="font-banner text-xl leading-tight font-bold">
                        {localized(boss.name)}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <MinionStats
                          speed={boss.speed}
                          defense={boss.defense}
                          className="text-lg"
                        />
                        <span className="flex items-center gap-1 text-base font-semibold">
                          <AltarIcon aria-hidden className="size-5" />
                          {m.boss_altars({
                            count: boss.altars.length,
                            spaces: boss.altars.join(', '),
                          })}
                        </span>
                      </span>
                      <span className="text-sm leading-snug">
                        <span className="font-semibold">{localized(boss.enemyAction.name)}:</span>{' '}
                        {localized(boss.enemyAction.effect)}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
