import type { Act, HeroCount } from '@/data'

import { isGameOver } from './end'
import type { DefeatCause, Game } from './types'

/**
 * A finished game as it is kept in the history (#14). Plain JSON, saved under its own
 * localStorage key, separate from the game and its undo history. Ids point into `@/data`;
 * names are looked up when rendering, except a custom hero's.
 */
export interface FinishedHero {
  readonly heroId: string | null
  /**
   * The name of a custom hero, which older versions of the app allowed. New games only
   * have base heroes, so this is `null` for them; old records keep their name.
   */
  readonly customName: string | null
  readonly playerName: string
  readonly damageTaken: number
  readonly focusSpent: number
  readonly knockouts: number
}

export interface FinishedGame {
  /** The game's id, so finishing the same game again replaces its entry. */
  readonly id: string
  readonly startedAt: number
  readonly endedAt: number
  /**
   * Milliseconds the game was played with the app visible (#22). Missing for games recorded
   * before it was tracked; their play time is wall-clock time.
   */
  readonly activeMs?: number
  readonly result: 'victory' | 'defeat'
  readonly cause: DefeatCause | null
  /** The act the game ended in. */
  readonly act: Act
  readonly heroCount: HeroCount
  /** `null` when the heroes never entered the Lair. */
  readonly bossId: string | null
  readonly heroes: readonly FinishedHero[]
  /** End turn presses. */
  readonly turns: number
  readonly minionsKilled: number
  readonly goblinsKilled: number
  /** Fewest steps the torch ever had left to the skull; 0 means it reached it. */
  readonly closestToSkull: number
}

/** Version of the saved history shape. */
export const FINISHED_GAME_SCHEMA_VERSION = 1

/**
 * The stats of a finished game; `null` while it is still being played. `activeMs` is its
 * active play time from the play clock, or `null` when that isn't known.
 */
export function summarizeGame(game: Game, activeMs: number | null = null): FinishedGame | null {
  if (!isGameOver(game)) return null
  return {
    id: game.id,
    startedAt: game.startedAt,
    endedAt: game.endedAt ?? game.startedAt,
    ...(activeMs === null ? {} : { activeMs }),
    result: game.status === 'victory' ? 'victory' : 'defeat',
    cause: game.status === 'defeat' ? game.defeatCause : null,
    act: game.act,
    heroCount: game.heroCount,
    bossId: game.boss?.id ?? null,
    heroes: game.heroes
      .toSorted((a, b) => a.seat - b.seat)
      .map((hero) => ({
        heroId: hero.heroId,
        customName: null,
        playerName: hero.playerName,
        damageTaken: hero.stats.damageTaken,
        focusSpent: hero.stats.focusSpent,
        knockouts: hero.stats.knockouts,
      })),
    turns: game.stats.turns,
    minionsKilled: game.stats.minionsKilled,
    goblinsKilled: game.stats.goblinsKilled,
    closestToSkull: game.stats.closestToSkull,
  }
}

/**
 * Play time in milliseconds: the active play time where it was tracked (#22), otherwise
 * from Start on the setup screen to the end.
 */
export function playTime(entry: Pick<FinishedGame, 'startedAt' | 'endedAt' | 'activeMs'>): number {
  return entry.activeMs ?? Math.max(0, entry.endedAt - entry.startedAt)
}

/** Identifies a hero across games: a base hero by id, a custom hero by name. */
export function heroKey(hero: Pick<FinishedHero, 'heroId' | 'customName'>): string {
  return hero.heroId ?? `custom:${(hero.customName ?? '').trim().toLowerCase()}`
}

export interface BossRecord {
  readonly bossId: string
  readonly played: number
  readonly wins: number
}

export interface HeroRecord {
  /** One of the heroes behind `heroKey`, for its name. */
  readonly hero: FinishedHero
  readonly played: number
}

export interface HistoryTotals {
  readonly played: number
  readonly wins: number
  /** 0..1; `null` when no game was played. */
  readonly winRate: number | null
  /** Games that reached the Lair, per boss, most played first. */
  readonly perBoss: readonly BossRecord[]
  /** Games lost before a boss was chosen. */
  readonly lostBeforeLair: number
  /** The most played hero; several when tied. Empty when no game was played. */
  readonly mostPlayed: readonly HeroRecord[]
}

/** Totals over the whole history (#14). */
export function historyTotals(entries: readonly FinishedGame[]): HistoryTotals {
  const wins = entries.filter((e) => e.result === 'victory').length

  const bosses = new Map<string, { played: number; wins: number }>()
  for (const entry of entries) {
    if (!entry.bossId) continue
    const record = bosses.get(entry.bossId) ?? { played: 0, wins: 0 }
    record.played += 1
    if (entry.result === 'victory') record.wins += 1
    bosses.set(entry.bossId, record)
  }
  const perBoss = [...bosses]
    .map(([bossId, r]) => ({ bossId, ...r }))
    .toSorted((a, b) => b.played - a.played || a.bossId.localeCompare(b.bossId))

  const heroes = new Map<string, HeroRecord>()
  for (const entry of entries) {
    // A hero counts once per game, even if the same custom name sits at two seats.
    const seen = new Set<string>()
    for (const hero of entry.heroes) {
      const key = heroKey(hero)
      if (seen.has(key)) continue
      seen.add(key)
      const record = heroes.get(key)
      heroes.set(key, { hero: record?.hero ?? hero, played: (record?.played ?? 0) + 1 })
    }
  }
  const top = Math.max(0, ...[...heroes.values()].map((r) => r.played))
  const mostPlayed = [...heroes]
    .filter(([, r]) => r.played === top && top > 0)
    .toSorted(([a], [b]) => a.localeCompare(b))
    .map(([, r]) => r)

  return {
    played: entries.length,
    wins,
    winRate: entries.length === 0 ? null : wins / entries.length,
    perBoss,
    lostBeforeLair: entries.filter((e) => !e.bossId).length,
    mostPlayed,
  }
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
const isCount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0

function isFinishedHero(value: unknown): value is FinishedHero {
  return (
    isObject(value) &&
    (typeof value.heroId === 'string' || value.heroId === null) &&
    (typeof value.customName === 'string' || value.customName === null) &&
    typeof value.playerName === 'string' &&
    isCount(value.damageTaken) &&
    isCount(value.focusSpent) &&
    isCount(value.knockouts)
  )
}

/** A structural check, so a broken entry is dropped instead of crashing the History screen. */
export function isFinishedGame(value: unknown): value is FinishedGame {
  return (
    isObject(value) &&
    typeof value.id === 'string' &&
    typeof value.startedAt === 'number' &&
    typeof value.endedAt === 'number' &&
    (value.activeMs === undefined || isCount(value.activeMs)) &&
    (value.result === 'victory' || value.result === 'defeat') &&
    (value.act === 1 || value.act === 2) &&
    (typeof value.bossId === 'string' || value.bossId === null) &&
    Array.isArray(value.heroes) &&
    value.heroes.every(isFinishedHero) &&
    isCount(value.turns) &&
    isCount(value.minionsKilled) &&
    isCount(value.goblinsKilled) &&
    isCount(value.closestToSkull)
  )
}
