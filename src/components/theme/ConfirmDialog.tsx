import { AlertDialog } from 'radix-ui'
import { useRef, type ReactNode, type RefObject } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import { Banner } from './Banner'

type ConfirmDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
  confirmLabel: string
  onConfirm: () => void
  cancelLabel?: string
  /** `destructive` paints the confirm button red, for actions that delete something. */
  tone?: 'default' | 'destructive'
  /**
   * Where the focus goes on close. Without it, the focus goes back to whatever had it when
   * the dialog opened. Pass it when that element goes away, e.g. a menu item.
   */
  returnFocusRef?: RefObject<HTMLElement | null>
}

/**
 * A themed "are you sure?" card with Cancel and Confirm. Cancel has the focus, so a
 * stray Enter never confirms. Tapping outside does nothing; Escape cancels.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  children,
  confirmLabel,
  onConfirm,
  cancelLabel,
  tone = 'default',
  returnFocusRef,
}: ConfirmDialogProps) {
  // Opened by state, not by a Radix trigger, so Radix can't give the focus back (#18).
  // Remember what had it and return there, or keyboard users land at the top of the page.
  const opener = useRef<HTMLElement | null>(null)
  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <AlertDialog.Content
          onOpenAutoFocus={() => {
            const active = document.activeElement
            opener.current =
              active instanceof HTMLElement && active !== document.body ? active : null
          }}
          onCloseAutoFocus={(e) => {
            const el = returnFocusRef?.current ?? opener.current
            if (!el?.isConnected) return
            e.preventDefault()
            el.focus()
          }}
          className={cn(
            'fixed top-1/2 left-1/2 z-50 flex w-[min(92vw,30rem)] -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-4 rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment px-6 pt-10 pb-6 text-center',
            'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
          )}
        >
          <Banner
            tone={tone === 'destructive' ? 'red' : 'ochre'}
            className="absolute -top-4 text-2xl"
          >
            <AlertDialog.Title asChild>
              <span>{title}</span>
            </AlertDialog.Title>
          </Banner>
          <AlertDialog.Description asChild>
            <div className="text-lg text-ink">{children}</div>
          </AlertDialog.Description>
          <div className="flex w-full flex-col-reverse gap-3 sm:flex-row">
            <AlertDialog.Cancel asChild>
              <Button variant="wood" size="lg" className="flex-1">
                {cancelLabel ?? m.confirm_cancel()}
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button
                variant={tone === 'destructive' ? 'destructive' : 'default'}
                size="lg"
                className="flex-1 whitespace-normal"
                onClick={onConfirm}
              >
                {confirmLabel}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}
