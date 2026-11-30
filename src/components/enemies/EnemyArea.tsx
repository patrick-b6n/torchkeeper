import type { Game } from '@/game'
import { m } from '@/paraglide/messages'

import { LairPanel } from './LairPanel'
import { MinionArea } from './MinionArea'

/**
 * The enemy areas below the heroes (#10 layout): minions (#11) in the wide column, the
 * Lair heart slots beside them; goblins (#12) and the boss (#13) join here. Stacked on a
 * phone, two columns from `lg`.
 */
export function EnemyArea({ game }: { game: Game }) {
  return (
    <section
      aria-label={m.enemy_area_label()}
      className="grid items-start gap-x-3 gap-y-6 pt-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      <MinionArea game={game} />
      <div className="flex flex-col gap-6">
        <LairPanel game={game} />
      </div>
    </section>
  )
}
