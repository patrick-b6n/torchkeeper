import { Trophy, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { EnemyActionIcon, GoblinIcon, SkullIcon, TorchIcon } from '@/components/icons/icons'
import { AlertCard } from '@/components/theme/AlertCard'
import type { BannerTone } from '@/components/theme/Banner'
import { Button } from '@/components/ui/button'
import { bossById, goblinBySlot, minionById } from '@/data'
import {
  dismissAlert,
  minionsInPlay,
  nextGoblin,
  resolveGoblinEncounter,
  type Game,
  type GameAlertKind,
} from '@/game'
import { localized } from '@/i18n/localized'
import { alertFeedback } from '@/lib/alertFeedback'
import { m } from '@/paraglide/messages'
import { undo, useGameStore } from '@/store/game'
import { useSettingsStore } from '@/store/settings'
import { useUiStore } from '@/store/ui'

const TITLE: Record<GameAlertKind, () => string> = {
  goblin: m.alert_goblin_title,
  enemy: m.alert_enemy_title,
  torchDie: m.alert_torch_die_title,
  defeat: m.alert_defeat_title,
  victory: m.alert_victory_title,
}

const TONE: Record<GameAlertKind, BannerTone> = {
  goblin: 'green',
  enemy: 'red',
  torchDie: 'ochre',
  defeat: 'stone',
  victory: 'ochre',
}

function GoblinAlertIcon({ game }: { game: Game }) {
  const slot = nextGoblin(game)
  return <GoblinIcon color={slot ? `var(--goblin-${slot})` : undefined} />
}

const ICON: Record<GameAlertKind, (props: { game: Game }) => ReactNode> = {
  goblin: GoblinAlertIcon,
  enemy: () => <EnemyActionIcon />,
  torchDie: () => <TorchIcon />,
  defeat: () => <SkullIcon />,
  victory: () => <Trophy className="text-torch-300" />,
}

function GoblinBody({ game }: { game: Game }) {
  const slot = nextGoblin(game)
  return (
    <div className="flex flex-col gap-2">
      {slot ? (
        <p>{m.alert_goblin_body({ slot, name: localized(goblinBySlot(slot).name) })}</p>
      ) : (
        <p className="font-semibold">{m.goblin_full_warning()}</p>
      )}
      {game.act === 2 && <p className="font-semibold">{m.alert_goblin_act2()}</p>}
    </div>
  )
}

function Step({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <li className="pl-1">
      <span className="font-semibold">{title}</span>
      {children}
    </li>
  )
}

function None() {
  return <p className="text-base text-ink-muted">{m.alert_enemy_none()}</p>
}

/** The Enemy Action activation order: hero abilities, goblins 1–4, minions left to right, boss. */
function EnemyBody({ game }: { game: Game }) {
  const minions = minionsInPlay(game)
  const boss = game.act === 2 && game.boss ? bossById(game.boss.id) : undefined
  return (
    <div className="flex flex-col gap-2 text-left">
      <p>{m.alert_enemy_intro()}</p>
      <ol className="flex list-decimal flex-col gap-2 pl-6 marker:font-bold">
        <Step title={m.alert_enemy_heroes()} />
        <Step title={m.alert_enemy_goblins()}>
          {game.goblins.length === 0 ? (
            <None />
          ) : (
            <>
              <p className="text-base">{m.goblin_announce_count({ count: game.goblins.length })}</p>
              <ul className="flex flex-col gap-1 text-base">
                {game.goblins.map((slot) => {
                  const goblin = goblinBySlot(slot)
                  return (
                    <li key={slot}>
                      <GoblinIcon
                        aria-hidden
                        className="mr-1 inline size-5 align-text-bottom"
                        color={`var(--goblin-${slot})`}
                      />
                      <span className="font-semibold">
                        {slot}. {localized(goblin.name)}
                      </span>
                      {': '}
                      {localized(goblin.behaviour)}
                    </li>
                  )
                })}
              </ul>
            </>
          )}
        </Step>
        <Step title={m.alert_enemy_minions()}>
          {minions.length === 0 ? (
            <None />
          ) : (
            <ul className="flex flex-col gap-1 text-base">
              {minions.map((minion) => {
                const data = minion.minionId ? minionById(minion.minionId) : undefined
                return (
                  <li key={minion.uid}>
                    <span className="font-semibold">
                      {data ? localized(data.name) : minion.custom?.name}
                    </span>
                    {': '}
                    {data ? localized(data.enemyAction) : m.alert_enemy_custom()}
                  </li>
                )
              })}
            </ul>
          )}
        </Step>
        {boss && (
          <Step title={m.alert_enemy_boss({ name: localized(boss.name) })}>
            <p className="text-base">
              <span className="font-semibold">{localized(boss.enemyAction.name)}</span>
              {': '}
              {localized(boss.enemyAction.effect)}
            </p>
          </Step>
        )}
      </ol>
    </div>
  )
}

function TorchDieBody({ game }: { game: Game }) {
  const boss = game.boss ? bossById(game.boss.id) : undefined
  if (!boss) return null
  return (
    <div className="flex flex-col gap-2">
      <p>{m.alert_torch_die_body()}</p>
      <p>
        <span className="font-semibold">
          {localized(boss.name)} – {localized(boss.torchDie.name)}
        </span>
        {': '}
        {localized(boss.torchDie.effect)}
      </p>
    </div>
  )
}

function DefeatBody({ game }: { game: Game }) {
  const text =
    game.defeatCause === 'goblins'
      ? m.alert_defeat_goblins()
      : game.defeatCause === 'exhausted'
        ? m.alert_defeat_exhausted()
        : m.alert_defeat_torch()
  return <p>{text}</p>
}

function VictoryBody({ game }: { game: Game }) {
  const boss = game.boss ? bossById(game.boss.id) : undefined
  return <p>{m.alert_victory_body({ boss: boss ? localized(boss.name) : '' })}</p>
}

const BODY: Record<GameAlertKind, (props: { game: Game }) => ReactNode> = {
  goblin: GoblinBody,
  enemy: EnemyBody,
  torchDie: TorchDieBody,
  defeat: DefeatBody,
  victory: VictoryBody,
}

/**
 * Buzzes/chimes once for alerts that a move just created, and returns a line for the
 * live region. Undo (the sequence counter goes back) and loading a saved game stay quiet.
 */
function useNewAlerts(game: Game): string {
  const seen = useRef({ id: game.id, seq: game.seq, alerts: game.alerts })
  const [message, setMessage] = useState('')

  useEffect(() => {
    const before = seen.current
    seen.current = { id: game.id, seq: game.seq, alerts: game.alerts }
    if (before.id !== game.id || game.seq <= before.seq) return
    const known = new Set(before.alerts.map((a) => a.id))
    const fresh = game.alerts.filter((a) => !known.has(a.id))
    if (fresh.length === 0) return
    alertFeedback(useSettingsStore.getState())
    setMessage(m.alert_announce({ titles: fresh.map((a) => TITLE[a.kind]()).join(', ') }))
  }, [game.id, game.seq, game.alerts])

  return message
}

/**
 * The event alert queue (#10). The oldest alert is shown as a card that has to be
 * acknowledged; the rest follow one by one. Dismissing is not an undo step (Undo on the
 * card takes back the move that fired it). Open alerts are saved with the game, so they
 * come back after a reload.
 */
export function EventAlerts({ game }: { game: Game }) {
  const applyQuietly = useGameStore((s) => s.applyQuietly)
  const apply = useGameStore((s) => s.apply)
  const setView = useUiStore((s) => s.setView)
  const message = useNewAlerts(game)
  const alert = game.alerts[0]
  const goblinSlot = nextGoblin(game)
  const count = game.alerts.length
  const AlertIcon = alert ? ICON[alert.kind] : null
  const Body = alert ? BODY[alert.kind] : null
  const ending = alert?.kind === 'defeat' || alert?.kind === 'victory'

  return (
    <>
      {alert && AlertIcon && Body && (
        <AlertCard
          key={alert.id}
          open
          title={TITLE[alert.kind]()}
          tone={TONE[alert.kind]}
          icon={<AlertIcon game={game} />}
          badge={[
            count > 1 ? m.alert_queue({ index: 1, count }) : '',
            alert.kind === 'defeat' || alert.kind === 'victory'
              ? ''
              : m.alert_space({ number: alert.space + 1 }),
          ]
            .filter(Boolean)
            .join(' · ')}
          onDismiss={() => applyQuietly((g) => dismissAlert(g, alert.id))}
          dismissLabel={
            alert.kind === 'goblin' ? m.alert_goblin_skip() : ending ? m.end_stay() : undefined
          }
          primaryAction={
            ending ? (
              // The game is over (#14): on to the end screen. Dismissing is quiet, so Undo
              // there still takes back the move that ended the game.
              <Button
                size="lg"
                className="w-full whitespace-normal"
                onClick={() => {
                  applyQuietly((g) => dismissAlert(g, alert.id))
                  setView('end')
                }}
              >
                {m.end_see_result()}
              </Button>
            ) : alert.kind === 'goblin' ? (
              <Button
                size="lg"
                className="w-full whitespace-normal"
                onClick={() =>
                  apply((g) => resolveGoblinEncounter(g, alert.id, { now: Date.now() }))
                }
              >
                <GoblinIcon aria-hidden />
                {goblinSlot === null
                  ? m.goblin_add_defeat()
                  : m.alert_goblin_add({ slot: goblinSlot })}
              </Button>
            ) : undefined
          }
          footer={
            <Button variant="link" className="self-center text-health-dark" onClick={undo}>
              <Undo2 aria-hidden />
              {m.game_undo()}
            </Button>
          }
        >
          <Body game={game} />
        </AlertCard>
      )}
      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </>
  )
}
