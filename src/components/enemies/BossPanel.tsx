import { BowArrow, Check, Sword, WandSparkles } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'

import { AltarIcon, EnemyActionIcon, HeartIcon, TorchIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { BOSS_HEALTH_MAX, bossById, type Boss, type CounterAttack } from '@/data'
import {
  canUncoverAltar,
  damageBoss,
  healBoss,
  healTarget,
  isAltarCovered,
  isBossBlocked,
  nextBossMarker,
  setAltarCovered,
  type BossState,
  type Game,
} from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import { MinionStats } from './MinionStats'

/** The boss panel's heading; EnemyArea moves focus here after entering the Lair. */
export const BOSS_HEADING_ID = 'boss-panel-heading'

const TRACK = Array.from({ length: BOSS_HEALTH_MAX + 1 }, (_, i) => i)

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

function counterText(counter: CounterAttack): string {
  return counter.kind === 'attack'
    ? m.boss_counter_attack({ modifier: signed(counter.modifier) })
    : m.boss_counter_focus({ modifier: signed(counter.modifier) })
}

/** Melee, missile and spell counter-attacks, each with its own icon and written label. */
function CounterAttacks({ boss }: { boss: Boss }) {
  const rows: { key: string; icon: ReactNode; label: string; counter: CounterAttack }[] = [
    {
      key: 'melee',
      icon: <Sword />,
      label: m.boss_counter_melee(),
      counter: boss.counterAttack.melee,
    },
    {
      key: 'missile',
      icon: <BowArrow />,
      label: m.boss_counter_missile(),
      counter: boss.counterAttack.missile,
    },
    {
      key: 'spell',
      icon: <WandSparkles />,
      label: m.boss_counter_spell(),
      counter: boss.counterAttack.spell,
    },
  ]
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h4 className="font-banner text-base font-bold tracking-wide text-parchment-300 uppercase">
        {m.boss_counter_title()}
      </h4>
      <dl className="grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 text-parchment-50">
        {rows.map((row) => (
          <div key={row.key} className="contents">
            <dt className="flex items-center gap-1.5 [&_svg]:size-5 [&_svg]:text-parchment-300">
              <span aria-hidden>{row.icon}</span>
              {row.label}
            </dt>
            <dd
              className={cn(
                'font-banner text-lg font-bold tabular-nums',
                row.counter.kind === 'focus' ? 'text-focus' : 'text-torch-300',
              )}
            >
              {counterText(row.counter)}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/**
 * The 0–8 track as on the card. Altar spaces carry the altar icon (dashed while open,
 * solid with a check once an altar marker covers them). Every boss marker is drawn as a
 * numbered token on its space. The written marker list below says the same for screen
 * readers, so the drawing itself is hidden from them.
 */
function HealthTrack({ boss, data }: { boss: BossState; data: Boss }) {
  return (
    <ol aria-hidden="true" className="grid grid-cols-9 gap-1">
      {TRACK.map((space) => {
        const altar = data.altars.includes(space)
        const covered = altar && isAltarCovered(boss, space)
        const here = boss.markers.flatMap((value, i) => (value === space ? [i] : []))
        return (
          <li
            key={space}
            data-space={space}
            className={cn(
              'flex min-h-24 min-w-0 flex-col items-center gap-1 rounded-[9px_6px_10px_5px] border-2 px-0.5 py-1',
              altar
                ? covered
                  ? 'border-int bg-int/45'
                  : 'border-dashed border-int bg-int/20'
                : 'border-stone-950/60 bg-stone-800',
            )}
          >
            <span className="font-banner text-lg leading-none font-bold text-parchment-50 tabular-nums">
              {space}
            </span>
            {altar && (
              <span className="relative">
                <AltarIcon style={{ width: 28, height: 28 }} />
                {covered && (
                  <Check
                    className="absolute -right-1.5 -bottom-1 rounded-full bg-parchment-50 text-stone-950"
                    style={{ width: 13, height: 13 }}
                    strokeWidth={4}
                  />
                )}
              </span>
            )}
            <span className="flex flex-wrap justify-center gap-0.5">
              {here.map((i) => (
                <span
                  key={i}
                  className={cn(
                    'grid size-[18px] place-items-center rounded-full border border-stone-950 bg-parchment-50 font-banner text-xs leading-none font-bold text-stone-950',
                    boss.lastDamaged === i && 'ring-2 ring-torch-300',
                  )}
                >
                  {i + 1}
                </span>
              ))}
            </span>
          </li>
        )
      })}
    </ol>
  )
}

/** One toggle per altar space: "Altar marker placed". */
function AltarToggle({
  boss,
  space,
  playing,
}: {
  boss: BossState
  space: number
  playing: boolean
}) {
  const apply = useGameStore((s) => s.apply)
  const hintId = useId()
  const covered = isAltarCovered(boss, space)
  const locked = covered && !canUncoverAltar(boss, space)

  return (
    <li className="flex flex-col gap-1">
      <button
        type="button"
        aria-pressed={covered}
        aria-describedby={locked ? hintId : undefined}
        disabled={!playing || locked}
        onClick={() => apply((g) => setAltarCovered(g, space, !covered))}
        className={cn(
          'flex min-h-tap w-full cursor-pointer items-center gap-3 rounded-[12px_8px_13px_7px] border-2 px-3 py-1.5 text-left focus-visible:ring-4 focus-visible:ring-torch-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60',
          covered
            ? 'border-int bg-stone-700 text-parchment-50'
            : 'border-dashed border-int/80 bg-stone-950/40 text-parchment-100',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'grid size-7 shrink-0 place-items-center rounded-md border-2',
            covered ? 'border-parchment-50 bg-parchment-50 text-stone-950' : 'border-parchment-300',
          )}
        >
          {covered && <Check className="size-5" strokeWidth={3.5} />}
        </span>
        <AltarIcon aria-hidden className="size-7 shrink-0" />
        <span className="flex min-w-0 flex-col">
          <span className="font-banner text-lg leading-tight font-bold">
            <span className="sr-only">{m.boss_altar_toggle()} </span>
            {m.boss_track_space({ number: space })}
          </span>
          {/* aria-pressed already says whether it is placed. */}
          <span aria-hidden className="text-sm leading-tight">
            {covered ? m.boss_altar_on() : m.boss_altar_off()}
          </span>
        </span>
      </button>
      {locked && playing && (
        <p id={hintId} className="text-sm text-parchment-300">
          {m.boss_altar_locked()}
        </p>
      )}
    </li>
  )
}

function Ability({
  icon,
  label,
  name,
  effect,
}: {
  icon: ReactNode
  label: string
  name: string
  effect: string
}) {
  return (
    <div className="flex gap-2 text-parchment-100">
      <span aria-hidden className="mt-0.5 shrink-0 [&_svg]:size-7">
        {icon}
      </span>
      <p className="leading-snug">
        <span className="block font-banner text-sm font-bold tracking-wide text-parchment-300 uppercase">
          {label}
        </span>
        <span className="font-semibold text-parchment-50">{name}:</span> {effect}
      </p>
    </div>
  )
}

/** Says what changed on the boss (also after Undo) in one polite live region. */
function useBossAnnouncement(game: Game, name: string): string {
  const [seen, setSeen] = useState(game)
  const [message, setMessage] = useState('')
  if (seen !== game) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen(game)
    const before = seen.boss
    const after = game.boss
    if (seen.id !== game.id) setMessage('')
    else if (!before && after) setMessage(m.boss_announce_enter({ boss: name }))
    else if (before && after && before !== after) {
      const changed = after.markers.findIndex((value, i) => value !== before.markers[i])
      const added = after.coveredAltars.find((s) => !before.coveredAltars.includes(s))
      const removed = before.coveredAltars.find((s) => !after.coveredAltars.includes(s))
      if (changed !== -1) {
        setMessage(
          m.boss_announce_marker({
            boss: name,
            number: changed + 1,
            value: after.markers[changed]!,
          }),
        )
      } else if (added !== undefined) setMessage(m.boss_announce_altar_on({ space: added }))
      else if (removed !== undefined) setMessage(m.boss_announce_altar_off({ space: removed }))
    }
  }
  return message
}

/**
 * The boss (#13), shown in Act 2: art, Speed, Defense, the counter-attacks, the Enemy
 * Action and torch-die abilities, and the 0–8 health track with one marker per hero.
 *
 * −1 damages the first marker with Health left that isn't stopped by an uncovered altar;
 * when every marker is stopped it is disabled with the hint "Place an altar marker". +1
 * heals the marker damaged most recently. Each altar space has its own toggle. Every
 * button is one undo step; the last marker reaching 0 wins the game.
 */
export function BossPanel({ game }: { game: Game }) {
  const apply = useGameStore((s) => s.apply)
  const boss = game.boss
  const data = boss ? bossById(boss.id) : undefined
  const name = data ? localized(data.name) : ''
  const message = useBossAnnouncement(game, name)
  const hintId = useId()
  if (game.act !== 2 || !boss || !data) return null

  const playing = game.status === 'playing'
  const next = nextBossMarker(boss)
  const blocked = isBossBlocked(boss)
  const heal = healTarget(boss)
  const total = boss.markers.reduce((sum, value) => sum + value, 0)
  const max = boss.markers.length * BOSS_HEALTH_MAX

  return (
    <Panel
      variant="stone"
      aria-labelledby={BOSS_HEADING_ID}
      title={
        <h3 id={BOSS_HEADING_ID} tabIndex={-1} className="focus:outline-none">
          {name}
        </h3>
      }
      titleTone="purple"
      className="gap-4 p-3 pt-9 sm:p-4 sm:pt-9"
    >
      <div className="flex flex-wrap items-start gap-x-5 gap-y-3">
        <ArtSlot
          name={`boss-${boss.id}`}
          className="size-24 shrink-0 rounded-[14px_9px_15px_8px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]"
        />
        <div className="flex flex-col gap-2">
          <MinionStats
            speed={data.speed}
            defense={data.defense}
            className="gap-x-4 text-3xl text-parchment-50 [&_svg]:size-8"
          />
          <p className="font-banner text-xl font-bold text-parchment-50 tabular-nums">
            <HeartIcon aria-hidden className="mr-1 inline size-6 align-text-bottom" />
            {m.boss_total({ value: total, max })}
          </p>
        </div>
        <CounterAttacks boss={data} />
      </div>

      <section aria-label={m.boss_track_title()} className="flex flex-col gap-2">
        <HealthTrack boss={boss} data={data} />
        <ul className="flex flex-wrap gap-x-3 gap-y-1 text-parchment-100">
          {boss.markers.map((value, i) => (
            <li key={i} className="flex items-center gap-1 tabular-nums">
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-full border border-stone-950 bg-parchment-50 font-banner text-xs leading-none font-bold text-stone-950"
              >
                {i + 1}
              </span>
              <span className="sr-only">{m.boss_marker_value({ number: i + 1, value })}</span>
              <span aria-hidden className="font-banner text-lg font-bold">
                {value}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <Button
              size="lg"
              className="flex-1 px-4"
              disabled={!playing || next === null}
              aria-label={m.boss_damage_label()}
              aria-describedby={blocked ? hintId : undefined}
              onClick={() => apply((g) => damageBoss(g, { now: Date.now() }))}
            >
              {m.boss_damage()}
            </Button>
            <Button
              size="lg"
              variant="secondary"
              className="px-5"
              disabled={!playing || heal === null}
              aria-label={m.boss_heal_label()}
              onClick={() => apply(healBoss)}
            >
              {m.boss_heal()}
            </Button>
          </div>
          {playing && blocked && (
            <p id={hintId} className="flex flex-col text-parchment-50">
              <span className="flex items-center gap-1.5 font-banner text-lg font-bold text-torch-300">
                <AltarIcon aria-hidden className="size-6" />
                {m.boss_blocked_hint()}
              </span>
              <span className="text-sm text-parchment-300">{m.boss_blocked_detail()}</span>
            </p>
          )}
          {playing && next !== null && (
            <p className="text-sm text-parchment-300">{m.boss_next_marker({ number: next + 1 })}</p>
          )}
          <div className="flex flex-col gap-1">
            <h4 className="font-banner text-base font-bold tracking-wide text-parchment-300 uppercase">
              {m.boss_altars_title()}
            </h4>
            <ul className="flex flex-col gap-2">
              {data.altars.map((space) => (
                <AltarToggle key={space} boss={boss} space={space} playing={playing} />
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          <Ability
            icon={<EnemyActionIcon />}
            label={m.boss_enemy_action()}
            name={localized(data.enemyAction.name)}
            effect={localized(data.enemyAction.effect)}
          />
          <Ability
            icon={<TorchIcon />}
            label={m.boss_torch_die()}
            name={localized(data.torchDie.name)}
            effect={localized(data.torchDie.effect)}
          />
        </div>
      </div>

      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </Panel>
  )
}
