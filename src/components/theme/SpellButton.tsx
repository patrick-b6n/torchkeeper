import { WandSparkles } from 'lucide-react'
import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { Banner, type BannerTone } from './Banner'
import { CloseButton } from './CloseButton'

/**
 * A round spell button on a panel's top edge that opens the card text (a hero's ability,
 * an enemy action, a goblin's behaviour, the boss's abilities) in a modal. It keeps the
 * text off the board until someone needs it. Put it in a `Panel`'s `action`.
 */
export function SpellButton({
  label,
  title,
  tone = 'stone',
  children,
}: {
  /** Accessible name of the button, e.g. "Ability of Sir Lanon: Divine Might". */
  label: string
  /** The modal's banner. */
  title: string
  tone?: BannerTone
  children: ReactNode
}) {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          // 44 px on purpose (WCAG minimum): it sits on the panel edge, a 56 px one covered
          // the content. The 56 px check in e2e/a11y.spec.ts skips it.
          data-tap-exempt
          className="group relative grid size-11 cursor-pointer place-items-center overflow-hidden rounded-full border-2 border-wood-900 bg-linear-to-b from-[#5a4330] to-[#3b2a1c] bg-clip-padding text-parchment-50 shadow-[0_3px_10px_rgb(0_0_0/0.35)] transition-[filter,transform] hover:brightness-125 active:translate-y-px"
        >
          {/* A light sweeps across while the button is hovered or focused. */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 animate-sheen bg-linear-to-r from-transparent via-parchment-50/35 to-transparent opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          />
          <WandSparkles aria-hidden className="relative size-[22px]" />
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(92vw,30rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
        >
          <div className="flex items-center justify-between gap-3 border-b-2 border-wood-900/30 p-3 pl-4">
            <Banner tone={tone} className="min-w-0 text-xl">
              <Dialog.Title asChild>
                <span className="min-w-0 break-words">{title}</span>
              </Dialog.Title>
            </Banner>
            <Dialog.Close asChild>
              <CloseButton />
            </Dialog.Close>
          </div>
          <div className="flex flex-col gap-4 overflow-y-auto overscroll-contain p-5 text-lg text-ink">
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
