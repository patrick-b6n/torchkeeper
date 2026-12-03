import { bossById, heroById } from '@/data'
import { playTime, type FinishedGame, type FinishedHero } from '@/game'
import { localized } from '@/i18n/localized'
import { m } from '@/paraglide/messages'
import { getLocale } from '@/paraglide/runtime'

/** A hero's display name in the history: the base hero's localized name or the custom name. */
export function finishedHeroName(hero: Pick<FinishedHero, 'heroId' | 'customName'>): string {
  const base = hero.heroId ? heroById(hero.heroId) : undefined
  return base ? localized(base.name) : (hero.customName ?? '')
}

export function bossName(bossId: string | null): string | null {
  const boss = bossId ? bossById(bossId) : undefined
  return boss ? localized(boss.name) : null
}

/** Short cause, e.g. "Boss defeated" or "Dungeon exhausted". */
export function causeLabel(entry: Pick<FinishedGame, 'result' | 'cause'>): string {
  if (entry.result === 'victory') return m.end_cause_victory()
  if (entry.cause === 'goblins') return m.end_cause_goblins()
  if (entry.cause === 'exhausted') return m.end_cause_exhausted()
  return m.end_cause_torch()
}

/** The full sentence the alerts use, e.g. "The torch reached the skull. Darkness …". */
export function causeSentence(entry: Pick<FinishedGame, 'result' | 'cause' | 'bossId'>): string {
  if (entry.result === 'victory')
    return m.alert_victory_body({ boss: bossName(entry.bossId) ?? '' })
  if (entry.cause === 'goblins') return m.alert_defeat_goblins()
  if (entry.cause === 'exhausted') return m.alert_defeat_exhausted()
  return m.alert_defeat_torch()
}

export function resultLabel(entry: Pick<FinishedGame, 'result'>): string {
  return entry.result === 'victory' ? m.alert_victory_title() : m.alert_defeat_title()
}

/** "1 h 23 min", "45 min" or "under 1 min". */
export function formatPlayTime(
  entry: Pick<FinishedGame, 'startedAt' | 'endedAt' | 'activeMs'>,
): string {
  const minutes = Math.floor(playTime(entry) / 60_000)
  if (minutes < 1) return m.end_duration_short()
  if (minutes < 60) return m.end_duration_m({ minutes })
  return m.end_duration_hm({ hours: Math.floor(minutes / 60), minutes: minutes % 60 })
}

export function formatTorchClosest(steps: number): string {
  return steps <= 0 ? m.end_torch_reached() : m.end_torch_steps({ count: steps })
}

export function formatDateTime(epoch: number): string {
  return new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium', timeStyle: 'short' }).format(
    epoch,
  )
}

export function formatPercent(rate: number): string {
  return new Intl.NumberFormat(getLocale(), { style: 'percent', maximumFractionDigits: 0 }).format(
    rate,
  )
}
