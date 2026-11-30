import { EnemyArea } from '@/components/enemies/EnemyArea'
import { HeroArea } from '@/components/hero/HeroArea'
import { Panel } from '@/components/theme/Panel'
import { EventAlerts } from '@/components/torch/EventAlerts'
import { TorchPanel } from '@/components/torch/TorchPanel'
import { Button } from '@/components/ui/button'
import { isGameOver } from '@/game'
import { m } from '@/paraglide/messages'
import { useGame } from '@/store/game'
import { useUiStore } from '@/store/ui'

import { SCREEN_LABELS } from './screens'

/**
 * The running game. Layout (#10), kept by #11–#13:
 * - Undo and the menu (with New game) are in the one-row app header.
 * - The torch strip comes first. On a landscape tablet it is one row (track left, buttons
 *   right) and sticks under the header.
 * - Then the heroes, then the enemy areas (Lair and minions #11, goblins #12, boss #13)
 *   below them, two columns from `lg`.
 * - Phone portrait: the same order, stacked; nothing but the header sticks.
 */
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
    <div className="flex flex-1 flex-col gap-4 px-3 pt-3 pb-6 lg:gap-3 lg:px-4 lg:pt-0">
      <h2 id="screen-title" className="sr-only">
        {SCREEN_LABELS.game()}
      </h2>
      {/* Landscape tablet: the torch strip stays under the header while heroes and enemies scroll. */}
      <div className="lg:landscape:sticky lg:landscape:top-16 lg:landscape:z-20 lg:landscape:-mx-4 lg:landscape:bg-stone-950/85 lg:landscape:px-4 lg:landscape:pt-1 lg:landscape:backdrop-blur-sm">
        <TorchPanel game={game} />
      </div>
      {isGameOver(game) && game.alerts.length === 0 && (
        // Back on the board after the game ended (#14): the way to the result stays in reach.
        <output className="flex flex-wrap items-center justify-between gap-3 rounded-md border-2 border-torch-700 bg-stone-900/90 px-4 py-2 text-parchment-100">
          <p className="text-lg font-semibold">{m.end_game_over()}</p>
          <Button onClick={() => setView('end')}>{m.end_see_result()}</Button>
        </output>
      )}
      <HeroArea game={game} />
      <EnemyArea game={game} />
      <EventAlerts game={game} />
    </div>
  )
}
