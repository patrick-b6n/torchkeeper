import { BowArrow, Sword, WandSparkles } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { AltarIcon, EnemyActionIcon, HeartIcon, TorchIcon } from '@/components/icons/icons'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Panel } from '@/components/theme/Panel'
import { SpellButton } from '@/components/theme/SpellButton'
import { Button } from '@/components/ui/button'
import { BOSS_HEALTH_MAX, bossById, type Boss, type CounterAttack } from '@/data'
import {
  damageBoss,
  healBoss,
  healTarget,
  isAltarCovered,
  isBossBlocked,
  isMarkerBlocked,
  nextAltarToCover,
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

/** The boss panel's heading; the game screen moves focus here after entering the Lair. */
export const BOSS_HEADING_ID = 'boss-panel-heading'

const SPACES = Array.from({ length: BOSS_HEALTH_MAX }, (_, i) => i + 1)

const signed = (n: number) => (n > 0 ? `+${n}` : `−${Math.abs(n)}`)

function counterText(counter: CounterAttack): string {
  return counter.kind === 'attack'
    ? m.boss_counter_attack({ modifier: signed(counter.modifier) })
    : m.boss_counter_focus({ modifier: signed(counter.modifier) })
}

/** Melee, missile and spell counter-attacks in one line, each with its own icon and label. */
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
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
      <h4 className="font-banner text-base font-bold tracking-wide text-parchment-300 uppercase">
        {m.boss_counter_title()}
      </h4>
      <dl className="flex flex-wrap items-center gap-x-4 gap-y-1 text-parchment-50">
        {rows.map((row) => (
          <div key={row.key} className="flex items-center gap-2">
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
 * The boss's Health, drawn like the hero and minion bars (`HealthBar`): one bar of 8 cells
 * per boss marker (one per hero), side by side, each with its value and a heart written
 * inside. The total is there for screen readers only. Each altar is drawn as a gate at the spot where it
 * stops a marker: solid with a full-colour altar once its altar marker is placed, dashed
 * and faded while it still blocks. The marker the last hit went to is outlined. The
 * drawing is hidden from screen readers; each segment's label says the same.
 */
/**
 * Columns per marker count, so the bars always split evenly: all in one row when there is
 * room, else 2 × 2 (4 markers) or one per line. They never wrap 3 + 1.
 */
const SEGMENT_COLUMNS: Record<number, string> = {
  2: '@sm:grid-cols-2',
  3: '@xl:grid-cols-3',
  4: '@sm:grid-cols-2 @3xl:grid-cols-4',
}

function HealthSegments({
  boss,
  data,
  revealed,
}: {
  boss: BossState
  data: Boss
  /** The boss just entered: the cells grow in one after another. */
  revealed: boolean
}) {
  return (
    <ol className={cn('grid gap-3.5', SEGMENT_COLUMNS[boss.markers.length])}>
      {boss.markers.map((value, index) => {
        const stopped = isMarkerBlocked(boss, index)
        return (
          <li key={index} className="flex min-w-0 flex-col gap-1 pt-6">
            <div className="relative">
              <ol
                aria-hidden="true"
                className={cn(
                  'grid grid-cols-8 gap-0.5 rounded-md bg-stone-950 p-1 shadow-[inset_0_2px_6px_rgb(0_0_0/0.6)]',
                  boss.lastDamaged === index && 'ring-2 ring-torch-300',
                )}
              >
                {SPACES.map((space) => {
                  // Altar a stops a marker standing on a + 1: its gate is on that cell's left edge.
                  const altar = data.altars.includes(space - 1) ? space - 1 : null
                  const covered = altar !== null && isAltarCovered(boss, altar)
                  return (
                    <li
                      key={space}
                      className={cn(
                        'relative h-12 rounded-[2px] first:rounded-l-[calc(var(--radius-md)-0.25rem)] last:rounded-r-[calc(var(--radius-md)-0.25rem)]',
                        space <= value
                          ? 'bg-linear-to-b from-[#e2463d] to-health-dark shadow-[inset_0_2px_0_rgb(255_255_255/0.25)]'
                          : 'bg-stone-500/35',
                        revealed && 'animate-grow',
                      )}
                      style={
                        revealed
                          ? { animationDelay: `${0.7 + (index * BOSS_HEALTH_MAX + space) * 0.03}s` }
                          : undefined
                      }
                    >
                      {altar !== null && (
                        <>
                          <span
                            className={cn(
                              'absolute -top-1.5 -bottom-1.5 -left-[3px] border-l-4',
                              covered
                                ? 'border-solid border-[#b48cea]'
                                : 'border-dashed border-int',
                            )}
                          />
                          <AltarIcon
                            className={cn(
                              'absolute -top-8 -left-3.5 size-6',
                              !covered && 'opacity-55',
                            )}
                          />
                        </>
                      )}
                    </li>
                  )
                })}
              </ol>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 font-banner text-2xl font-bold text-white tabular-nums [text-shadow:0_2px_0_rgb(0_0_0/0.7),0_0_3px_rgb(0_0_0/0.9)]"
              >
                <HeartIcon className="size-7 drop-shadow-[0_2px_1px_rgb(0_0_0/0.8)]" />
                {value} / {BOSS_HEALTH_MAX}
              </span>
            </div>
            <span className={cn('text-sm', stopped ? 'font-semibold text-torch-300' : 'sr-only')}>
              <span className="sr-only">
                {m.boss_marker_value({ number: index + 1, value })} ·{' '}
              </span>
              {stopped && m.boss_marker_stopped()}
            </span>
          </li>
        )
      })}
    </ol>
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
    <div className="flex gap-2 text-ink">
      <span aria-hidden className="mt-0.5 shrink-0 [&_svg]:size-7">
        {icon}
      </span>
      <p className="leading-snug">
        <span className="block font-banner text-sm font-bold tracking-wide text-ink-muted uppercase">
          {label}
        </span>
        <span className="font-semibold">{name}:</span> {effect}
      </p>
    </div>
  )
}

/** Says what changed on the boss (also after Undo) in one polite live region. */
function useBossAnnouncement(game: Game, name: string): { message: string; revealed: boolean } {
  const [seen, setSeen] = useState(game)
  const [message, setMessage] = useState('')
  // True once the boss entered in this session, so the reveal plays then and not on load.
  const [revealed, setRevealed] = useState(false)
  if (seen !== game) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen(game)
    const before = seen.boss
    const after = game.boss
    if (seen.id !== game.id || !after) setRevealed(false)
    if (seen.id !== game.id) setMessage('')
    else if (!before && after) {
      setMessage(m.boss_announce_enter({ boss: name }))
      setRevealed(true)
    } else if (before && after && before !== after) {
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
  return { message, revealed }
}

/**
 * The boss (#13), shown in Act 2: art, Defense, Speed and the counter-attacks in one row,
 * then the Health bar with −1 / +1 and "Place altar marker". The Enemy Action and
 * torch-die abilities are behind the spell button.
 *
 * −1 damages the first marker with Health left that isn't stopped by an uncovered altar;
 * when every marker is stopped it is disabled and "Place altar marker" lights up. +1 heals
 * the marker damaged most recently. "Place altar marker" covers the altar that stops a
 * marker now, or the next one ahead. Every button is one undo step (Undo also takes an
 * altar marker back); the last marker reaching 0 wins the game.
 */
export function BossPanel({ game }: { game: Game }) {
  const apply = useGameStore((s) => s.apply)
  const boss = game.boss
  const data = boss ? bossById(boss.id) : undefined
  const name = data ? localized(data.name) : ''
  const { message, revealed } = useBossAnnouncement(game, name)
  if (game.act !== 2 || !boss || !data) return null

  const playing = game.status === 'playing'
  const next = nextBossMarker(boss)
  const blocked = isBossBlocked(boss)
  const heal = healTarget(boss)
  const altar = nextAltarToCover(boss)
  const total = boss.markers.reduce((sum, value) => sum + value, 0)
  const max = boss.markers.length * BOSS_HEALTH_MAX

  return (
    <Panel
      variant="stone"
      aria-labelledby={BOSS_HEADING_ID}
      title={
        <h3
          id={BOSS_HEADING_ID}
          tabIndex={-1}
          className={cn('focus:outline-none', revealed && 'inline-block animate-slam')}
        >
          {name}
        </h3>
      }
      titleTone="purple"
      action={
        <SpellButton label={m.boss_abilities_open({ name })} title={name} tone="purple">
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
        </SpellButton>
      }
      className={cn('gap-4 p-3 pt-9 sm:p-4 sm:pt-9', revealed && 'animate-quake')}
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <ArtSlot
          name={`boss-${boss.id}`}
          className="size-24 shrink-0 rounded-[14px_9px_15px_8px] shadow-[inset_0_0_0_2px_rgb(0_0_0/0.35)]"
        />
        <MinionStats
          speed={data.speed}
          defense={data.defense}
          className="gap-x-4 text-3xl text-parchment-50 [&_svg]:size-8"
        />
        <CounterAttacks boss={data} />
      </div>

      {/* The bars sit below room for the altar icons (pt-6); the buttons start there too. */}
      <section aria-label={m.boss_track_title()} className="flex items-start gap-3">
        <Button
          variant="secondary"
          size="icon"
          className="mt-6 text-3xl"
          disabled={!playing || next === null}
          aria-label={m.boss_damage_label()}
          onClick={() => apply((g) => damageBoss(g, { now: Date.now() }))}
        >
          −1
        </Button>
        <div className="@container flex min-w-0 flex-1 flex-col gap-1">
          <p className="sr-only">
            {total} / {m.counter_of()} {max}
          </p>
          <HealthSegments boss={boss} data={data} revealed={revealed} />
        </div>
        <Button
          variant="secondary"
          size="icon"
          className="mt-6 text-3xl"
          disabled={!playing || heal === null}
          aria-label={m.boss_heal_label()}
          onClick={() => apply(healBoss)}
        >
          +1
        </Button>
      </section>

      {altar !== null && (
        <Button
          size="lg"
          variant={playing && blocked ? 'default' : 'wood'}
          className={cn(
            'self-end whitespace-normal',
            playing && blocked && 'ring-4 ring-torch-300/70 ring-offset-2 ring-offset-stone-900',
          )}
          disabled={!playing}
          onClick={() => apply((g) => setAltarCovered(g, altar, true))}
        >
          <AltarIcon aria-hidden />
          {m.boss_place_altar({ space: altar })}
        </Button>
      )}

      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </Panel>
  )
}
