import { HeartIcon } from '@/components/icons/icons'
import { Counter } from '@/components/theme/Counter'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { BOSS_HEALTH_MAX, BOSSES, lairHeartSlots, MINIONS, minionById } from '@/data'
import { activeTorchLayout, addMinion, changeMinionHealth, startSpace, type Game } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'
import { useGameStore, useUndoHistory } from '@/store/game'

const step = (next: number, current: number): 1 | -1 => (next > current ? 1 : -1)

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
 * Dev-only: raw minion controls for the game store, so a minion kill (+6 torch, Lair slot)
 * and the Enemy Action alert can be tried in the browser. Heroes (#8) and the torch (#10)
 * have real panels; #11 replaces the rest and deletes this file. Not in production builds.
 */
export default function StoreSandbox() {
  const game = useGameStore((s) => s.game)
  const apply = useGameStore((s) => s.apply)
  const steps = useUndoHistory((s) => s.pastStates.length)
  if (!game) return null

  const nextMinion = MINIONS[game.minions.length % MINIONS.length]!
  const nextBoss = BOSSES[0]!

  return (
    <Panel
      variant="stone"
      title={m.dev_sandbox_title()}
      titleTone="stone"
      className="gap-4 p-4 pt-8"
    >
      <p className="text-sm text-parchment-300">{m.dev_sandbox_intro()}</p>
      <p data-testid="sandbox-summary" className="font-mono text-sm text-parchment-100">
        {m.dev_sandbox_summary({
          lair: game.lairFilled,
          slots: lairHeartSlots(game.heroCount),
          kills: game.stats.minionsKilled,
          steps,
        })}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          onClick={() => apply((g) => addMinion(g, { minionId: nextMinion.id }))}
        >
          {m.dev_sandbox_add_minion({ name: localized(nextMinion.name) })}
        </Button>
        {game.act === 1 && (
          <Button variant="secondary" onClick={() => apply((g) => enterAct2(g, nextBoss.id))}>
            {m.dev_sandbox_act2({ boss: localized(nextBoss.name) })}
          </Button>
        )}
      </div>

      {game.minions.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {game.minions.map((minion) => {
            const name = minion.minionId
              ? localized(minionById(minion.minionId)!.name)
              : (minion.custom?.name ?? '')
            return (
              <li key={minion.uid}>
                <Panel className="gap-3 p-4" aria-label={name}>
                  <h3 className="font-banner text-xl font-bold text-ink uppercase">
                    {name}
                    {minion.killed && (
                      <span className="text-health-dark"> · {m.dev_sandbox_killed()}</span>
                    )}
                  </h3>
                  {!minion.killed && (
                    <Counter
                      label={m.icon_health()}
                      icon={<HeartIcon />}
                      tone="health"
                      value={minion.health}
                      max={minion.maxHealth}
                      onChange={(v) =>
                        apply((g) => changeMinionHealth(g, minion.uid, step(v, minion.health)))
                      }
                    />
                  )}
                </Panel>
              </li>
            )
          })}
        </ul>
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
