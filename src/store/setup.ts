import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
  heroById,
  HERO_COUNTS,
  isValidCustomHero,
  type CustomHeroInput,
  type DicePool,
  type HeroCount,
} from '@/data'
import type { GameSetup, SeatSetup } from '@/game'

/** localStorage key of the setup screen's draft, so a reload mid-setup keeps the picks. */
export const SETUP_STORAGE_KEY = 'torchkeeper.setup'

/** The most seats a game can have; the draft always keeps this many. */
export const MAX_SEATS = 4

/** What a seat on the setup screen holds before the game starts. */
export type SeatChoice =
  | { readonly kind: 'hero'; readonly heroId: string }
  | { readonly kind: 'custom'; readonly custom: CustomHeroInput }

export interface SeatDraft {
  readonly choice: SeatChoice | null
  readonly playerName: string
}

export interface SetupDraft {
  readonly heroCount: HeroCount
  /**
   * Always `MAX_SEATS` long. Only the first `heroCount` are in play; the rest keep their
   * picks so going 4 → 2 → 4 heroes doesn't lose them.
   */
  readonly seats: readonly SeatDraft[]
}

export interface SetupState extends SetupDraft {
  setHeroCount: (count: HeroCount) => void
  chooseHero: (seat: number, heroId: string) => void
  chooseCustom: (seat: number, custom: CustomHeroInput) => void
  setPlayerName: (seat: number, name: string) => void
  /** Back to an empty draft (after a game starts). */
  reset: () => void
}

const EMPTY_SEAT: SeatDraft = { choice: null, playerName: '' }

export function emptyDraft(): SetupDraft {
  return { heroCount: 2, seats: Array.from({ length: MAX_SEATS }, () => EMPTY_SEAT) }
}

/** Base heroes picked by the seats in play, mapped to the seat that has them. */
export function takenHeroes(draft: SetupDraft): Map<string, number> {
  const taken = new Map<string, number>()
  draft.seats.slice(0, draft.heroCount).forEach((seat, i) => {
    if (seat.choice?.kind === 'hero' && !taken.has(seat.choice.heroId)) {
      taken.set(seat.choice.heroId, i)
    }
  })
  return taken
}

/**
 * Drops a base hero from any seat in play that repeats an earlier seat's pick. That can
 * only happen when the hero count grows and a hidden seat comes back into play.
 */
function withoutDuplicates(draft: SetupDraft): SetupDraft {
  const seen = new Set<string>()
  let changed = false
  const seats = draft.seats.map((seat, i) => {
    if (i >= draft.heroCount || seat.choice?.kind !== 'hero') return seat
    if (seen.has(seat.choice.heroId)) {
      changed = true
      return { ...seat, choice: null }
    }
    seen.add(seat.choice.heroId)
    return seat
  })
  return changed ? { ...draft, seats } : draft
}

export function setHeroCount(draft: SetupDraft, heroCount: HeroCount): SetupDraft {
  if (heroCount === draft.heroCount) return draft
  return withoutDuplicates({ ...draft, heroCount })
}

function setSeat(draft: SetupDraft, seat: number, fn: (s: SeatDraft) => SeatDraft): SetupDraft {
  if (seat < 0 || seat >= draft.heroCount) return draft
  return { ...draft, seats: draft.seats.map((s, i) => (i === seat ? fn(s) : s)) }
}

/** Puts a base hero on a seat. A hero that another seat in play has is refused. */
export function chooseHero(draft: SetupDraft, seat: number, heroId: string): SetupDraft {
  if (!heroById(heroId)) return draft
  const holder = takenHeroes(draft).get(heroId)
  if (holder !== undefined && holder !== seat) return draft
  return setSeat(draft, seat, (s) => ({ ...s, choice: { kind: 'hero', heroId } }))
}

export function chooseCustom(draft: SetupDraft, seat: number, custom: CustomHeroInput): SetupDraft {
  if (!isValidCustomHero(custom)) return draft
  return setSeat(draft, seat, (s) => ({ ...s, choice: { kind: 'custom', custom } }))
}

export function setPlayerName(draft: SetupDraft, seat: number, playerName: string): SetupDraft {
  return setSeat(draft, seat, (s) => ({ ...s, playerName }))
}

/** Seats in play (0-based) that still need a hero. */
export function missingSeats(draft: SetupDraft): number[] {
  return draft.seats.slice(0, draft.heroCount).flatMap((seat, i) => (seat.choice ? [] : [i]))
}

/** The setup `startGame` takes, or `null` while a seat in play has no hero. */
export function toGameSetup(draft: SetupDraft): GameSetup | null {
  if (missingSeats(draft).length > 0) return null
  const seats = draft.seats.slice(0, draft.heroCount).flatMap((seat): SeatSetup[] => {
    const playerName = seat.playerName.trim()
    const { choice } = seat
    if (!choice) return []
    return [
      choice.kind === 'hero'
        ? { heroId: choice.heroId, playerName }
        : { custom: choice.custom, playerName },
    ]
  })
  return { seats }
}

// Reading a saved draft ------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function readCustom(value: unknown): CustomHeroInput | null {
  if (!isRecord(value)) return null
  const { name, maxHealth, maxFocus, speed, defense, dice } = value
  if (typeof name !== 'string' || typeof maxHealth !== 'number' || typeof maxFocus !== 'number')
    return null
  const custom: CustomHeroInput = {
    name,
    maxHealth,
    maxFocus,
    ...(typeof speed === 'number' && { speed }),
    ...(typeof defense === 'number' && { defense }),
    ...(isRecord(dice) && { dice: readDice(dice) }),
  }
  return isValidCustomHero(custom) ? custom : null
}

function readDice(dice: Record<string, unknown>): Partial<DicePool> {
  const out: Partial<Record<keyof DicePool, number>> = {}
  for (const kind of ['str', 'agi', 'int'] as const) {
    const n = dice[kind]
    if (typeof n === 'number') out[kind] = n
  }
  return out
}

function isHeroCount(value: unknown): value is HeroCount {
  return HERO_COUNTS.some((n) => n === value)
}

function readChoice(value: unknown): SeatChoice | null {
  if (!isRecord(value)) return null
  if (value.kind === 'hero' && typeof value.heroId === 'string' && heroById(value.heroId)) {
    return { kind: 'hero', heroId: value.heroId }
  }
  if (value.kind === 'custom') {
    const custom = readCustom(value.custom)
    return custom ? { kind: 'custom', custom } : null
  }
  return null
}

/** A saved draft, cleaned up: anything unreadable falls back to an empty seat or 2 heroes. */
export function readDraft(persisted: unknown): SetupDraft {
  const draft = emptyDraft()
  if (!isRecord(persisted)) return draft
  const heroCount = isHeroCount(persisted.heroCount) ? persisted.heroCount : draft.heroCount
  const saved = Array.isArray(persisted.seats) ? (persisted.seats as unknown[]) : []
  const seats = draft.seats.map((empty, i): SeatDraft => {
    const s = saved[i]
    if (!isRecord(s)) return empty
    return {
      choice: readChoice(s.choice),
      playerName: typeof s.playerName === 'string' ? s.playerName : '',
    }
  })
  return withoutDuplicates({ heroCount, seats })
}

/**
 * The setup screen's draft (#7). Saved on every change so a reload mid-setup keeps it; not
 * part of the game or its undo history.
 */
export const useSetupStore = create<SetupState>()(
  persist(
    (set) => ({
      ...emptyDraft(),
      setHeroCount: (count) => set((s) => setHeroCount(s, count)),
      chooseHero: (seat, heroId) => set((s) => chooseHero(s, seat, heroId)),
      chooseCustom: (seat, custom) => set((s) => chooseCustom(s, seat, custom)),
      setPlayerName: (seat, name) => set((s) => setPlayerName(s, seat, name)),
      reset: () => set(emptyDraft()),
    }),
    {
      name: SETUP_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ heroCount, seats }): SetupDraft => ({ heroCount, seats }),
      merge: (persisted, current) => ({ ...current, ...readDraft(persisted) }),
    },
  ),
)

export function draftOf(state: SetupState): SetupDraft {
  return { heroCount: state.heroCount, seats: state.seats }
}
