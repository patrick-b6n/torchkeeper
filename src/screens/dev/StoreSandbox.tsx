import { HeartIcon, FocusIcon, TorchIcon } from '@/components/icons/icons'
import { Counter } from '@/components/theme/Counter'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { heroById, lairHeartSlots, MINIONS, minionById } from '@/data'
import {
  activeTorchLayout,
  addMinion,
  changeHeroFocus,
  changeHeroHealth,
  changeMinionHealth,
  isUnconscious,
  nudgeTorch,
  restHero,
  stepsToSkull,
} from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'
import { useGameStore, useUndoHistory } from '@/store/game'
import { useUiStore } from '@/store/ui'

const step = (next: number, current: number): 1 | -1 => (next > current ? 1 : -1)

/** Dev-only: starts a 2-hero game, for checking the store before the setup screen exists (#7). */
export function StartSampleGameButton() {
  const startGame = useGameStore((s) => s.startGame)
  const setView = useUiStore((s) => s.setView)
  return (
    <Button
      variant="wood"
      className="self-start"
      onClick={() => {
        startGame({ seats: [{ heroId: 'sir-lanon', playerName: 'Ann' }, { heroId: 'wyn' }] })
        setView('game')
      }}
    >
      {m.dev_sandbox_start()}
    </Button>
  )
}

/**
 * Dev-only: raw controls for the game store, so undo, compound actions and reloads can be
 * tried in the browser. Replaced by the real panels in #8–#13. Not in production builds.
 */
export default function StoreSandbox() {
  const game = useGameStore((s) => s.game)
  const apply = useGameStore((s) => s.apply)
  const steps = useUndoHistory((s) => s.pastStates.length)
  if (!game) return null

  const layout = activeTorchLayout(game.act)
  const nextMinion = MINIONS[game.minions.length % MINIONS.length]!

  return (
    <Panel
      variant="stone"
      title={m.dev_sandbox_title()}
      titleTone="stone"
      className="gap-4 p-4 pt-8"
    >
      <p className="text-parchment-200 text-sm">{m.dev_sandbox_intro()}</p>
      <p data-testid="sandbox-summary" className="font-mono text-sm text-parchment-100">
        {m.dev_sandbox_summary({
          torch: game.torch,
          left: stepsToSkull(layout, game.torch),
          lair: game.lairFilled,
          slots: lairHeartSlots(game.heroCount),
          kills: game.stats.minionsKilled,
          steps,
        })}
      </p>

      <div className="grid gap-4 md:grid-cols-2">
        {game.heroes.map((hero) => {
          const name = hero.heroId
            ? localized(heroById(hero.heroId)!.name)
            : (hero.custom?.name ?? '')
          return (
            <Panel key={hero.seat} className="gap-3 p-4" aria-label={name}>
              <h3 className="font-banner text-2xl font-bold text-ink uppercase">
                {name}
                {hero.playerName && <span className="text-ink-muted"> · {hero.playerName}</span>}
                {isUnconscious(hero) && (
                  <span className="text-health-dark"> · {m.dev_sandbox_unconscious()}</span>
                )}
              </h3>
              <Counter
                label={m.icon_health()}
                icon={<HeartIcon />}
                tone="health"
                value={hero.health}
                max={hero.maxHealth}
                onChange={(v) => apply((g) => changeHeroHealth(g, hero.seat, step(v, hero.health)))}
              />
              <Counter
                label={m.icon_focus()}
                icon={<FocusIcon />}
                tone="focus"
                value={hero.focus}
                max={hero.maxFocus}
                onChange={(v) => apply((g) => changeHeroFocus(g, hero.seat, step(v, hero.focus)))}
              />
              <Button variant="wood" onClick={() => apply((g) => restHero(g, hero.seat))}>
                {m.dev_sandbox_rest()}
              </Button>
            </Panel>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <TorchIcon className="size-8" aria-hidden />
        <Button variant="secondary" onClick={() => apply((g) => nudgeTorch(g, -1))}>
          {m.dev_sandbox_torch_down()}
        </Button>
        <Button variant="secondary" onClick={() => apply((g) => nudgeTorch(g, 1))}>
          {m.dev_sandbox_torch_up()}
        </Button>
        <Button
          variant="secondary"
          onClick={() => apply((g) => addMinion(g, { minionId: nextMinion.id }))}
        >
          {m.dev_sandbox_add_minion({ name: localized(nextMinion.name) })}
        </Button>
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
