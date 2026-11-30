import { useState } from 'react'

import { enterLair, type Game } from '@/game'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { BOSS_HEADING_ID, BossPanel } from './BossPanel'
import { BossPicker } from './BossPicker'
import { GoblinPanel } from './GoblinPanel'
import { LairPanel } from './LairPanel'
import { MinionArea } from './MinionArea'

/**
 * The enemy areas below the heroes (#10 layout). Wide column: the boss (#13, Act 2) above
 * the minions (#11). Narrow column: the Lair heart slots (Act 1) and the goblins (#12).
 * Stacked on a phone, two columns from `lg`.
 *
 * "Enter the Lair" opens the boss picker; picking a boss enters Act 2 as one undo step and
 * moves focus to the boss panel.
 */
export function EnemyArea({ game }: { game: Game }) {
  const apply = useGameStore((s) => s.apply)
  const [picking, setPicking] = useState(false)

  const enter = (bossId: string) => {
    apply((g) => enterLair(g, bossId))
    setPicking(false)
    requestAnimationFrame(() => {
      const heading = document.getElementById(BOSS_HEADING_ID)
      heading?.focus()
      heading?.scrollIntoView?.({ block: 'center' })
    })
  }

  return (
    <section
      aria-label={m.enemy_area_label()}
      className="grid items-start gap-x-3 gap-y-6 pt-3 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        <BossPanel game={game} />
        <MinionArea game={game} />
      </div>
      <div className="flex flex-col gap-6">
        <LairPanel game={game} onEnter={() => setPicking(true)} />
        <GoblinPanel game={game} />
      </div>
      <BossPicker open={picking} onOpenChange={setPicking} onPick={enter} />
    </section>
  )
}
