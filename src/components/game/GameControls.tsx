import { Undo2 } from 'lucide-react'
import { useId, useState } from 'react'

import { ConfirmDialog } from '@/components/theme/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { m } from '@/paraglide/messages'
import { undo, useCanUndo, useGameStore, useUndoHistory } from '@/store/game'
import { useUiStore } from '@/store/ui'

/** Undoes the last action. Always shown on the game screen; disabled when there is nothing to undo. */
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

/** "New game": asks first, then drops the game and its undo history and goes to setup. */
export function NewGameButton({
  className,
  variant = 'outline',
}: {
  className?: string
  variant?: 'outline' | 'wood'
}) {
  const [open, setOpen] = useState(false)
  const clearGame = useGameStore((s) => s.clearGame)
  const setView = useUiStore((s) => s.setView)

  return (
    <>
      <Button variant={variant} className={className} onClick={() => setOpen(true)}>
        {m.game_new()}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={m.game_new_confirm_title()}
        confirmLabel={m.game_new_confirm_action()}
        tone="destructive"
        onConfirm={() => {
          clearGame()
          setView('setup')
        }}
      >
        {m.game_new_confirm_body()}
      </ConfirmDialog>
    </>
  )
}

/** The bar at the top of the game screen. Stays in view while the screen scrolls. */
export function GameControls() {
  return (
    <div className="sticky top-0 z-20 flex flex-wrap items-center justify-end gap-2 border-b-2 border-wood-900 bg-stone-950/85 p-2 backdrop-blur-sm">
      <NewGameButton />
      <UndoButton className="min-w-36" />
    </div>
  )
}
