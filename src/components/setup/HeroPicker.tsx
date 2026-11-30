import { Dialog } from 'radix-ui'
import { useState, type ReactNode } from 'react'

import { Banner } from '@/components/theme/Banner'
import { Button } from '@/components/ui/button'
import { HEROES, type CustomHeroInput } from '@/data'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import type { SeatChoice } from '@/store/setup'

import { CustomHeroForm } from './CustomHeroForm'
import { HeroCard } from './HeroCard'
import { baseHeroInfo } from './heroInfo'

const TILE =
  'flex min-h-tap w-full items-center justify-between gap-2 rounded-[12px_8px_13px_7px] border-2 border-wood-900/50 bg-parchment-50/60 p-2 text-left shadow-[0_2px_0_rgb(0_0_0/0.2)] transition-[filter,transform] hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:saturate-50 aria-pressed:border-torch-700 aria-pressed:bg-torch-300/40 aria-pressed:shadow-[inset_0_0_0_2px_var(--torch-700)]'

type HeroPickerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** 0-based seat this picker fills. */
  seat: number
  current: SeatChoice | null
  /** Base heroes other seats already have, mapped to that seat (0-based). */
  taken: ReadonlyMap<string, number>
  onChooseHero: (heroId: string) => void
  onChooseCustom: (custom: CustomHeroInput) => void
  /** The button that opens the picker. As the dialog's trigger it gets the focus back (#18). */
  children: ReactNode
}

/**
 * Pick a seat's hero: one of the 8 base heroes or a custom one. A hero another seat
 * already has can't be picked again and says which seat has it.
 */
export function HeroPicker({
  open,
  onOpenChange,
  seat,
  current,
  taken,
  onChooseHero,
  onChooseCustom,
  children,
}: HeroPickerProps) {
  const [customOpen, setCustomOpen] = useState(false)
  const close = () => {
    onOpenChange(false)
    setCustomOpen(false)
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) setCustomOpen(false)
        onOpenChange(next)
      }}
    >
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(calc(100vw-1.5rem),56rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-wood-900/30 p-3 pl-4">
            <Banner tone="ochre" className="text-xl">
              <Dialog.Title asChild>
                <span>
                  {customOpen
                    ? m.setup_custom_title({ seat: seat + 1 })
                    : m.setup_pick_title({ seat: seat + 1 })}
                </span>
              </Dialog.Title>
            </Banner>
            <Dialog.Close asChild>
              <Button variant="wood">{m.setup_close()}</Button>
            </Dialog.Close>
          </div>
          <div className="overflow-y-auto overscroll-contain p-4">
            {customOpen ? (
              <CustomHeroForm
                initial={current?.kind === 'custom' ? current.custom : null}
                onBack={() => setCustomOpen(false)}
                onSubmit={(custom) => {
                  onChooseCustom(custom)
                  close()
                }}
              />
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {HEROES.map((hero) => {
                  const holder = taken.get(hero.id)
                  const takenElsewhere = holder !== undefined && holder !== seat
                  const selected = current?.kind === 'hero' && current.heroId === hero.id
                  return (
                    <li key={hero.id}>
                      <button
                        type="button"
                        className={TILE}
                        disabled={takenElsewhere}
                        aria-pressed={selected}
                        onClick={() => {
                          onChooseHero(hero.id)
                          close()
                        }}
                      >
                        <HeroCard hero={baseHeroInfo(hero)} />
                        {takenElsewhere && (
                          <span className="shrink-0 rounded bg-stone-700 px-2 py-0.5 font-banner text-sm font-bold text-parchment-50 uppercase">
                            {m.setup_taken_by({ seat: holder + 1 })}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
                <li>
                  <button
                    type="button"
                    className={TILE}
                    aria-pressed={current?.kind === 'custom'}
                    onClick={() => setCustomOpen(true)}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <CustomHeroArt />
                      <span className="flex min-w-0 flex-col gap-0.5">
                        <span className="font-banner text-xl leading-tight font-bold text-ink">
                          {m.setup_custom_hero()}
                        </span>
                        <span className="text-sm leading-tight text-ink-muted">
                          {current?.kind === 'custom' ? current.custom.name : m.setup_custom_hint()}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              </ul>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/** Stand-in face for the custom hero tile: a "+" on stone, in the size of a hero's art. */
function CustomHeroArt() {
  return (
    <span
      aria-hidden="true"
      className="grid size-16 shrink-0 place-items-center rounded-[10px_7px_11px_6px] tk-stone font-banner text-4xl font-bold text-parchment-100"
    >
      +
    </span>
  )
}
