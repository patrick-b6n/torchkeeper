import { Check, Menu } from 'lucide-react'
import { DropdownMenu } from 'radix-ui'
import { useRef, useState } from 'react'

import { NewGameDialog, UndoButton } from '@/components/game/GameControls'
import { TorchIcon } from '@/components/icons/icons'
import { ConfirmDialog } from '@/components/theme/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { exhaustDungeon } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { SCREEN_LABELS, SCREENS } from '@/screens/screens'
import { useGame, useGameStore } from '@/store/game'
import { useUiStore, type View } from '@/store/ui'

const ITEM =
  'flex min-h-tap cursor-pointer items-center gap-3 rounded-md px-3 font-banner text-lg font-bold tracking-wide uppercase outline-none select-none data-[highlighted]:bg-stone-700 data-[highlighted]:text-torch-300 data-[disabled]:opacity-45'

/** Screens and New game, behind one button so the header stays a single row. */
function AppMenu({ showStyleguide }: { showStyleguide: boolean }) {
  const view = useUiStore((s) => s.view)
  const setView = useUiStore((s) => s.setView)
  const game = useGame()
  const [confirmNew, setConfirmNew] = useState(false)
  // The menu item that opened a dialog is gone by the time it closes: return to the menu.
  const menuButton = useRef<HTMLButtonElement>(null)
  const [confirmExhausted, setConfirmExhausted] = useState(false)
  const apply = useGameStore((s) => s.apply)
  // Only in Act 1: the dungeon is fully explored and no Lair Door was found (#14).
  const canExhaust = game?.status === 'playing' && game.act === 1

  const views: View[] = showStyleguide ? [...SCREENS, 'styleguide'] : [...SCREENS]

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger asChild>
          <Button
            ref={menuButton}
            variant="outline"
            className="min-w-tap px-3 sm:px-4"
            aria-label={m.nav_menu()}
          >
            <Menu aria-hidden />
            <span aria-hidden className="hidden sm:inline">
              {m.nav_menu()}
            </span>
          </Button>
        </DropdownMenu.Trigger>
        <DropdownMenu.Portal>
          <DropdownMenu.Content
            align="end"
            sideOffset={6}
            className="z-40 flex max-h-[calc(100dvh-5rem)] min-w-60 flex-col gap-0.5 overflow-y-auto rounded-lg border-2 border-wood-900 bg-stone-900 p-1.5 text-parchment-100 shadow-[0_8px_24px_rgb(0_0_0/0.6)]"
          >
            <DropdownMenu.Label className="sr-only">{m.nav_label()}</DropdownMenu.Label>
            <DropdownMenu.RadioGroup
              value={view}
              onValueChange={(value) => {
                const next = views.find((v) => v === value)
                if (next) setView(next)
              }}
            >
              {views.map((v) => (
                <DropdownMenu.RadioItem key={v} value={v} className={ITEM}>
                  <span className="flex size-5 items-center justify-center">
                    <DropdownMenu.ItemIndicator>
                      <Check aria-hidden className="size-5" />
                    </DropdownMenu.ItemIndicator>
                  </span>
                  {v === 'styleguide' ? m.screen_styleguide() : SCREEN_LABELS[v]()}
                </DropdownMenu.RadioItem>
              ))}
            </DropdownMenu.RadioGroup>
            {game && (
              <>
                <DropdownMenu.Separator className="my-1 h-0.5 bg-wood-900" />
                {canExhaust && (
                  <DropdownMenu.Item className={ITEM} onSelect={() => setConfirmExhausted(true)}>
                    <span className="size-5" />
                    {m.exhausted_menu()}
                  </DropdownMenu.Item>
                )}
                <DropdownMenu.Item className={ITEM} onSelect={() => setConfirmNew(true)}>
                  <span className="size-5" />
                  {m.game_new()}
                </DropdownMenu.Item>
              </>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Portal>
      </DropdownMenu.Root>
      <NewGameDialog open={confirmNew} onOpenChange={setConfirmNew} returnFocusRef={menuButton} />
      <ConfirmDialog
        returnFocusRef={menuButton}
        open={confirmExhausted}
        onOpenChange={setConfirmExhausted}
        title={m.exhausted_confirm_title()}
        confirmLabel={m.exhausted_confirm_action()}
        tone="destructive"
        onConfirm={() => {
          apply((g) => exhaustDungeon(g, { now: Date.now() }))
          setView('end')
        }}
      >
        {m.exhausted_confirm_body()}
      </ConfirmDialog>
    </>
  )
}

/**
 * One compact row on every screen (#10): the title, Undo while a game is on screen, and the
 * menu. It stays at the top while the page scrolls. 64px tall; the game screen's sticky
 * torch strip sits right under it (`top-16`).
 */
export function AppHeader({ showStyleguide }: { showStyleguide: boolean }) {
  const view = useUiStore((s) => s.view)
  const game = useGame()
  // On the game screen the header holds only Undo and the menu; the board needs the room.
  const inGame = view === 'game' && game !== null

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b-4 border-wood-900 bg-stone-950/85 px-3 shadow-[0_4px_16px_rgb(0_0_0/0.5)] backdrop-blur-sm">
      <h1
        className={cn(
          'mr-auto flex min-w-0 items-center gap-2 text-xl font-black text-torch-300 sm:text-2xl',
          inGame && 'sr-only',
        )}
      >
        <TorchIcon className="size-8 shrink-0 animate-flicker" />
        <span className="truncate">{m.app_title()}</span>
      </h1>
      {inGame && <span aria-hidden className="mr-auto" />}
      {inGame && <UndoButton className="sm:min-w-36" />}
      <AppMenu showStyleguide={showStyleguide} />
    </header>
  )
}
