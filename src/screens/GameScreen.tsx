import { useState } from 'react'

import { BOSS_HEADING_ID } from '@/components/enemies/BossPanel'
import { BossPicker } from '@/components/enemies/BossPicker'
import { EnemyArea } from '@/components/enemies/EnemyArea'
import { LairPanel } from '@/components/enemies/LairPanel'
import { HeroArea } from '@/components/hero/HeroArea'
import { Panel } from '@/components/theme/Panel'
import { EventAlerts } from '@/components/torch/EventAlerts'
import { TorchPanel } from '@/components/torch/TorchPanel'
import { Button } from '@/components/ui/button'
import { canEnterLair, enterLair, isGameOver } from '@/game'
import { m } from '@/paraglide/messages'
import { useGame, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

import { SCREEN_LABELS } from './screens'

/**
 * The running game. Layout (#10), kept by #11–#13:
 * - Undo and the menu (with New game) are in the one-row app header.
 * - The torch strip comes first and sticks under the header on a landscape tablet. Above it
 *   go the things the table should act on now: "The game is over" with the way to the
 *   result, or the Lair once it can be entered.
 * - Then the heroes, then the enemies (boss #13, goblins #12, minions #11), with the locked
 *   Lair (#11) in a narrow column next to them from `lg`.
 * - Phone portrait: the same order, stacked; nothing but the header sticks.
 */
export function GameScreen() {
  const game = useGame()
  const setView = useUiStore((s) => s.setView)
  const apply = useGameStore((s) => s.apply)
  const [picking, setPicking] = useState(false)

  // Picking a boss enters Act 2 as one undo step and moves the focus to the boss panel.
  const enter = (bossId: string) => {
    apply((g) => enterLair(g, bossId))
    setPicking(false)
    requestAnimationFrame(() => {
      const heading = document.getElementById(BOSS_HEADING_ID)
      heading?.focus()
      heading?.scrollIntoView?.({ block: 'center' })
    })
  }

  if (!game) {
    return (
      <div className="flex flex-1 flex-col p-4 pt-8">
        <Panel aria-labelledby="screen-title" className="mx-auto w-full max-w-3xl gap-4 p-6">
          <h2 id="screen-title" className="text-2xl font-bold text-ink">
            {SCREEN_LABELS.game()}
          </h2>
          <p className="text-ink">{m.game_none()}</p>
          <Button variant="wood" className="self-start" onClick={() => setView('setup')}>
            {SCREEN_LABELS.setup()}
          </Button>
        </Panel>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-4 px-3 pt-3 pb-6 lg:gap-3 lg:px-4 lg:pt-0">
      <h2 id="screen-title" className="sr-only">
        {SCREEN_LABELS.game()}
      </h2>
      {isGameOver(game) && game.alerts.length === 0 && (
        // Back on the board after the game ended (#14): the way to the result stays in reach.
        <output className="flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-torch-700 bg-stone-900/90 px-4 py-2 text-parchment-100 lg:mt-3">
          <p className="text-lg font-semibold">{m.end_game_over()}</p>
          <Button onClick={() => setView('end')}>{m.end_see_result()}</Button>
        </output>
      )}
      {canEnterLair(game) && <LairPanel game={game} bar onEnter={() => setPicking(true)} />}
      {/* Landscape tablet: the torch strip stays under the header while heroes and enemies scroll. */}
      <div className="lg:landscape:sticky lg:landscape:top-16 lg:landscape:z-20 lg:landscape:-mx-4 lg:landscape:bg-stone-950/85 lg:landscape:px-4 lg:landscape:pt-1 lg:landscape:backdrop-blur-sm">
        <TorchPanel game={game} />
      </div>
      <HeroArea game={game} />
      <EnemyArea game={game} onEnterLair={() => setPicking(true)} />
      <BossPicker open={picking} onOpenChange={setPicking} onPick={enter} />
      <EventAlerts game={game} />
    </div>
  )
}
