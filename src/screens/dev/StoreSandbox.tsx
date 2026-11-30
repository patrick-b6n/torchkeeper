import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { BOSS_HEALTH_MAX, BOSSES } from '@/data'
import { activeTorchLayout, startSpace, type Game } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

/** A stand-in for "Enter the Lair" (#13), so Act 2 can be played before it exists. */
function enterAct2(game: Game, bossId: string): Game {
  return {
    ...game,
    act: 2,
    torch: startSpace(activeTorchLayout(2), game.heroCount),
    boss: {
      id: bossId,
      markers: game.heroes.map(() => BOSS_HEALTH_MAX),
      coveredAltars: [],
      lastDamaged: null,
    },
  }
}

/**
 * Dev-only: a stand-in for "Enter the Lair" (Act 2 with the first boss), so Act 2 can be
 * played before #13 exists, and the game state as JSON. Minions (#11) have their real
 * panel now; #13 deletes this file. Not in production builds.
 */
export default function StoreSandbox() {
  const game = useGameStore((s) => s.game)
  const apply = useGameStore((s) => s.apply)
  if (!game) return null

  const nextBoss = BOSSES[0]!

  return (
    <Panel
      variant="stone"
      title={m.dev_sandbox_title()}
      titleTone="stone"
      className="gap-4 p-4 pt-8"
    >
      <p className="text-sm text-parchment-300">{m.dev_sandbox_intro()}</p>
      {game.act === 1 && (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => apply((g) => enterAct2(g, nextBoss.id))}
        >
          {m.dev_sandbox_act2({ boss: localized(nextBoss.name) })}
        </Button>
      )}
      <details className="text-parchment-100">
        <summary className="min-h-tap cursor-pointer content-center font-semibold">
          {m.dev_sandbox_state()}
        </summary>
        <pre className="max-h-96 overflow-auto rounded bg-stone-950 p-3 text-xs">
          {JSON.stringify(game, null, 2)}
        </pre>
      </details>
    </Panel>
  )
}
