import { AlertDialog } from 'radix-ui'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import { Banner, type BannerTone } from './Banner'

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
 * turn again (#18). Focus the card's first button (its main action) instead.
 */
function focusCard(event: Event) {
  rememberOpener()
  const card = event.currentTarget
  if (!(card instanceof HTMLElement)) return
  event.preventDefault()
  card.querySelector('button')?.focus()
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
  /** Called by the dismiss button (and Escape). The card only closes through this. */
  onDismiss: () => void
  icon?: ReactNode
  tone?: BannerTone
  dismissLabel?: string
  /** Shown above the dismiss button, which then turns into a quieter secondary button. */
  primaryAction?: ReactNode
  /** Small extra controls under the dismiss button, e.g. Undo. */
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
            'fixed top-1/2 left-1/2 z-50 flex w-[min(92vw,30rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment px-6 pt-10 pb-6 text-center',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
        >
          <Banner tone={tone} className="absolute -top-4 text-2xl">
            <AlertDialog.Title asChild>
              <span>{title}</span>
            </AlertDialog.Title>
          </Banner>
          {badge && <p className="text-sm font-semibold text-ink-muted">{badge}</p>}
          {icon && <div className="[&_svg]:size-16">{icon}</div>}
          <AlertDialog.Description asChild>
            <div className="max-h-[50dvh] w-full overflow-y-auto text-lg text-ink">{children}</div>
          </AlertDialog.Description>
          <div className="flex w-full flex-col gap-3">
            {primaryAction}
            <AlertDialog.Action asChild>
              <Button size="lg" variant={primaryAction ? 'wood' : 'default'} className="w-full">
                {dismissLabel ?? m.alert_dismiss()}
              </Button>
            </AlertDialog.Action>
            {footer}
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
