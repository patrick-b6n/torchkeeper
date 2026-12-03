import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import { Banner, type BannerTone } from './Banner'
import { CloseButton } from './CloseButton'

/**
 * The control that had the focus before the first card of a queue opened, e.g. End turn.
 * Shared by all cards, so a queue of alerts hands it on and the last one returns there
 * (#18). Without it the focus falls to the top of the page.
 */
let opener: HTMLElement | null = null

function rememberOpener() {
  const active = document.activeElement
  if (!(active instanceof HTMLElement) || active === document.body) return
  if (active.closest('[role="alertdialog"], [role="dialog"]')) return
  opener = active
}

/**
 * Radix puts the focus on an AlertDialog's Cancel button, and these cards have none, so
 * the focus would stay on the board behind the card, where a second Enter presses End
 * turn again (#18). Focus the card's main action, or its × when it has none.
 */
function focusCard(event: Event) {
  rememberOpener()
  const card = event.currentTarget
  if (!(card instanceof HTMLElement)) return
  event.preventDefault()
  // The main action if there is one, otherwise the ×. Never Undo: Enter must not undo.
  const target =
    card.querySelector<HTMLElement>('[data-card-primary] button') ??
    card.querySelector<HTMLElement>('[data-card-close]')
  target?.focus()
}

function returnFocus(event: Event) {
  if (!opener?.isConnected) return
  event.preventDefault()
  opener.focus()
}

type AlertCardProps = {
  open: boolean
  title: string
  children: ReactNode
  /** Called by the × in the header (and Escape). The card only closes through this. */
  onDismiss: () => void
  icon?: ReactNode
  tone?: BannerTone
  /** Accessible name of the ×, e.g. "Close without adding". Default "Got it". */
  dismissLabel?: string
  /** The card's main button, e.g. "See the result". */
  primaryAction?: ReactNode
  /** Small extra controls under it, e.g. Undo. */
  footer?: ReactNode
  /** A short line above the icon, e.g. "Event 1 of 3". */
  badge?: string
}

/**
 * A themed modal card for game events. It never closes by itself or by tapping
 * outside: the table has to acknowledge it.
 */
export function AlertCard({
  open,
  title,
  children,
  onDismiss,
  icon,
  tone = 'red',
  dismissLabel,
  primaryAction,
  footer,
  badge,
}: AlertCardProps) {
  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onDismiss()
      }}
    >
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content
          onOpenAutoFocus={focusCard}
          onCloseAutoFocus={returnFocus}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-2rem)] w-[min(92vw,30rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment text-center',
            'animate-card-drop shadow-[0_24px_60px_rgb(0_0_0/0.7)]',
          )}
        >
          {/* Header as on every modal: banner left, × right */}
          <div className="flex items-center justify-between gap-3 border-b-2 border-wood-900/30 p-3 pl-4">
            <Banner tone={tone} className="min-w-0 origin-left animate-unfurl text-xl">
              <AlertDialog.Title asChild>
                <span className="min-w-0 break-words">{title}</span>
              </AlertDialog.Title>
            </Banner>
            <CloseButton
              data-card-close
              label={dismissLabel ?? m.alert_dismiss()}
              onClick={onDismiss}
            />
          </div>
          <div className="flex flex-col items-center gap-4 overflow-y-auto overscroll-contain px-6 pt-4 pb-6">
            {badge && <p className="text-sm font-semibold text-ink-muted">{badge}</p>}
            {icon && (
              <div className="relative grid animate-icon-pop place-items-center [&_svg]:size-16">
                {icon}
              </div>
            )}
            <AlertDialog.Description asChild>
              <div className="w-full animate-rise text-lg text-ink">{children}</div>
            </AlertDialog.Description>
            {(primaryAction || footer) && (
              <div className="flex w-full animate-rise flex-col gap-3 [animation-delay:0.55s]">
                {primaryAction && <div data-card-primary>{primaryAction}</div>}
                {footer}
              </div>
            )}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
