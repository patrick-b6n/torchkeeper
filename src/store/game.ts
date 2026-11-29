import { temporal, type TemporalState } from 'zundo'
import { create, useStore } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
  createGame,
  GAME_SCHEMA_VERSION,
  isGame,
  migrateGame,
  type Game,
  type GameSetup,
} from '@/game'

/** localStorage keys. The undo history is saved next to the game it belongs to. */
export const GAME_STORAGE_KEY = 'torchkeeper.game'
export const HISTORY_STORAGE_KEY = 'torchkeeper.game.history'

/** Undo covers this many user actions (#1). */
export const UNDO_LIMIT = 50

/** The part of the state that is saved and that undo steps copy. */
export interface GameSnapshot {
  readonly game: Game | null
}

export interface GameStoreState extends GameSnapshot {
  /**
   * Applies one user action. **One call is one undo step**, side effects included, so a
   * rule function should do everything an action causes (e.g. a minion kill moves the
   * torch and fills a Lair slot in the same call). Nothing is recorded when there is no
   * game or the function returns the game unchanged.
   */
  apply: (action: (game: Game) => Game) => void
  /**
   * Changes the game without an undo step, for acknowledgements such as dismissing an
   * alert (#10). Undoing the next action keeps the change; undoing an earlier one
   * restores the state from before it.
   */
  applyQuietly: (action: (game: Game) => Game) => void
  /** Starts a new game with an empty undo history. */
  startGame: (setup: GameSetup) => void
  /** "New game" (after the user confirmed): drops the game and its undo history. */
  clearGame: () => void
}

type HistorySnapshot = Pick<TemporalState<GameSnapshot>, 'pastStates' | 'futureStates'>

function newGameId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

function snapshotGame(value: unknown): unknown {
  return typeof value === 'object' && value !== null && 'game' in value ? value.game : undefined
}

function readGame(persisted: unknown): Game | null {
  const game = snapshotGame(persisted)
  return isGame(game) ? game : null
}

function isSnapshotList(list: unknown): list is GameSnapshot[] {
  return Array.isArray(list) && list.every((s: unknown) => isGame(snapshotGame(s)))
}

function historyLists(persisted: unknown): { pastStates: unknown; futureStates: unknown } {
  if (typeof persisted !== 'object' || persisted === null)
    return { pastStates: [], futureStates: [] }
  return {
    pastStates: 'pastStates' in persisted ? persisted.pastStates : [],
    futureStates: 'futureStates' in persisted ? persisted.futureStates : [],
  }
}

/** Keeps the history only if every snapshot holds a valid game; anything else drops all of it. */
function readHistory(persisted: unknown): HistorySnapshot {
  const { pastStates, futureStates } = historyLists(persisted)
  if (!isSnapshotList(pastStates) || !isSnapshotList(futureStates)) {
    return { pastStates: [], futureStates: [] }
  }
  return { pastStates: pastStates.slice(-UNDO_LIMIT), futureStates }
}

function migrateSnapshot(snapshot: unknown, version: number): GameSnapshot | null {
  const game = migrateGame(snapshotGame(snapshot), version)
  return game ? { game } : null
}

function migrateList(list: unknown, version: number): GameSnapshot[] | null {
  if (!Array.isArray(list)) return null
  const out: GameSnapshot[] = []
  for (const s of list as unknown[]) {
    const migrated = migrateSnapshot(s, version)
    if (!migrated) return null
    out.push(migrated)
  }
  return out
}

function migrateHistory(persisted: unknown, version: number): HistorySnapshot {
  const { pastStates, futureStates } = historyLists(persisted)
  const past = migrateList(pastStates, version)
  const future = migrateList(futureStates, version)
  if (!past || !future) return { pastStates: [], futureStates: [] }
  return { pastStates: past, futureStates: future }
}

export const useGameStore = create<GameStoreState>()(
  persist(
    temporal(
      (set, get) => ({
        game: null,
        apply: (action) => {
          const { game } = get()
          if (!game) return
          const next = action(game)
          if (next !== game) set({ game: next })
        },
        applyQuietly: (action) => {
          const { game } = get()
          if (!game) return
          const next = action(game)
          if (next === game) return
          const history = useGameStore.temporal.getState()
          history.pause()
          set({ game: next })
          history.resume()
        },
        startGame: (setup) => {
          set({ game: createGame(setup, { id: newGameId(), now: Date.now() }) })
          useGameStore.temporal.getState().clear()
        },
        clearGame: () => {
          set({ game: null })
          useGameStore.temporal.getState().clear()
        },
      }),
      {
        limit: UNDO_LIMIT,
        partialize: (state): GameSnapshot => ({ game: state.game }),
        wrapTemporal: (init) =>
          persist(init, {
            name: HISTORY_STORAGE_KEY,
            version: GAME_SCHEMA_VERSION,
            storage: createJSONStorage(() => localStorage),
            partialize: ({ pastStates, futureStates }) => ({ pastStates, futureStates }),
            migrate: migrateHistory,
            merge: (persisted, current) => ({ ...current, ...readHistory(persisted) }),
          }),
      },
    ),
    {
      name: GAME_STORAGE_KEY,
      version: GAME_SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: (state): GameSnapshot => ({ game: state.game }),
      migrate: (persisted, version) => ({
        game: migrateSnapshot(persisted, version)?.game ?? null,
      }),
      merge: (persisted, current) => ({ ...current, game: readGame(persisted) }),
    },
  ),
)

/**
 * The two saves are written one after the other. If they ever disagree (a failed write,
 * a game dropped as invalid), the history is cleared rather than undoing into another game.
 */
function reconcileHistory() {
  const { game } = useGameStore.getState()
  const history = useGameStore.temporal.getState()
  const snapshots = [...history.pastStates, ...history.futureStates]
  if (snapshots.length === 0) return
  if (!game || snapshots.some((s) => s.game?.id !== game.id)) history.clear()
}

reconcileHistory()

export function useGame(): Game | null {
  return useGameStore((s) => s.game)
}

export function useUndoHistory<T>(selector: (state: TemporalState<GameSnapshot>) => T): T {
  return useStore(useGameStore.temporal, selector)
}

export function useCanUndo(): boolean {
  return useUndoHistory((s) => s.pastStates.length > 0)
}

/** Undoes the last user action. */
export function undo(): void {
  useGameStore.temporal.getState().undo()
}
