import { Undo2 } from 'lucide-react'
import { useId, useState, type RefObject } from 'react'

import { ConfirmDialog } from '@/components/theme/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { m } from '@/paraglide/messages'
import { undo, useCanUndo, useGameStore, useUndoHistory } from '@/store/game'
import { useUiStore } from '@/store/ui'

/** Undoes the last action. Always in the header on the game screen; disabled when there is nothing to undo. */
export function UndoButton({ className }: { className?: string }) {
  const canUndo = useCanUndo()
  const steps = useUndoHistory((s) => s.pastStates.length)

  const stepsId = useId()

  return (
    <>
      <Button
        variant="secondary"
        className={className}
        disabled={!canUndo}
        onClick={undo}
        aria-describedby={stepsId}
      >
        <Undo2 aria-hidden />
        {m.game_undo()}
      </Button>
      <span id={stepsId} className="sr-only">
        {m.game_undo_steps({ count: steps })}
      </span>
    </>
  )
}

/** The "Start a new game?" confirmation. Confirming drops the game and its undo history and opens setup. */
export function NewGameDialog({
  open,
  onOpenChange,
  returnFocusRef,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  returnFocusRef?: RefObject<HTMLElement | null>
}) {
  const clearGame = useGameStore((s) => s.clearGame)
  const setView = useUiStore((s) => s.setView)

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title={m.game_new_confirm_title()}
      confirmLabel={m.game_new_confirm_action()}
      tone="destructive"
      returnFocusRef={returnFocusRef}
      onConfirm={() => {
        clearGame()
        setView('setup')
      }}
    >
      {m.game_new_confirm_body()}
    </ConfirmDialog>
  )
}

/** "New game": asks first, then drops the game and its undo history and goes to setup. */
export function NewGameButton({
  className,
  variant = 'outline',
}: {
  className?: string
  variant?: 'outline' | 'wood'
}) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <Button variant={variant} className={className} onClick={() => setOpen(true)}>
        {m.game_new()}
      </Button>
      <NewGameDialog open={open} onOpenChange={setOpen} />
    </>
  )
}
