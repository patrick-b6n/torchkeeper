import { canEnterLair, type Game } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import { BossPanel } from './BossPanel'
import { GoblinPanel } from './GoblinPanel'
import { LairPanel } from './LairPanel'
import { MinionArea } from './MinionArea'

/**
 * The enemy areas below the heroes (#10 layout): the boss (#13, Act 2), the goblins (#12)
 * and the minions (#11), in that order. While the Lair is locked (Act 1), its heart slots
 * sit in a narrow column next to them from `lg`; once it can be entered it moves above the
 * torch strip (see `GameScreen`), and in Act 2 it is gone, so the enemies take the full
 * width.
 */
export function EnemyArea({ game, onEnterLair }: { game: Game; onEnterLair: () => void }) {
  const lairInColumn = game.act === 1 && !canEnterLair(game)

  return (
    <section
      aria-label={m.enemy_area_label()}
      className={cn(
        'grid items-start gap-x-3 gap-y-6 pt-3',
        lairInColumn && 'lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]',
      )}
    >
      <div className="flex min-w-0 flex-col gap-6">
        <BossPanel game={game} />
        <GoblinPanel game={game} />
        <MinionArea game={game} />
      </div>
      {lairInColumn && (
        <div className="flex flex-col gap-6">
          <LairPanel game={game} onEnter={onEnterLair} />
        </div>
      )}
    </section>
  )
}
