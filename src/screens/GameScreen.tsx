import { lazy, Suspense } from 'react'

import { GameControls } from '@/components/game/GameControls'
import { HeroArea } from '@/components/hero/HeroArea'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { m } from '@/paraglide/messages'
import { useGame } from '@/store/game'
import { useUiStore } from '@/store/ui'

import { SCREEN_LABELS } from './screens'

// Dev-only buttons that drive the torch and minions until their panels land (#10–#13).
const StoreSandbox = import.meta.env.DEV ? lazy(() => import('./dev/StoreSandbox')) : null

/** The running game: the hero panels (#8); torch and enemies come with #10–#13. Undo and New game are always here. */
export function GameScreen() {
  const game = useGame()
  const setView = useUiStore((s) => s.setView)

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
    <div className="flex flex-1 flex-col">
      <GameControls />
      <div className="flex flex-1 flex-col gap-6 p-4">
        <h2 id="screen-title" className="sr-only">
          {SCREEN_LABELS.game()}
        </h2>
        <HeroArea game={game} />
        {StoreSandbox && (
          <Suspense fallback={null}>
            <StoreSandbox />
          </Suspense>
        )}
      </div>
    </div>
  )
}
