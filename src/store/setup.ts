import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import { heroById, HERO_COUNTS, type HeroCount } from '@/data'
import type { GameSetup, SeatSetup } from '@/game'

/** localStorage key of the setup screen's draft, so a reload mid-setup keeps the picks. */
export const SETUP_STORAGE_KEY = 'torchkeeper.setup'

/** The most seats a game can have; the draft always keeps this many. */
export const MAX_SEATS = 4

/** What a seat on the setup screen holds before the game starts. */
export interface SeatChoice {
  readonly kind: 'hero'
  readonly heroId: string
}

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
    return [{ heroId: choice.heroId, playerName }]
  })
  return { seats }
}

// Reading a saved draft ------------------------------------------------------------------

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isHeroCount(value: unknown): value is HeroCount {
  return HERO_COUNTS.some((n) => n === value)
}

function readChoice(value: unknown): SeatChoice | null {
  if (!isRecord(value)) return null
  if (value.kind === 'hero' && typeof value.heroId === 'string' && heroById(value.heroId)) {
    return { kind: 'hero', heroId: value.heroId }
  }
  return null
}

/**
 * A saved draft, cleaned up: anything unreadable (including a custom hero from an older
 * version) falls back to an empty seat or 2 heroes.
 */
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
