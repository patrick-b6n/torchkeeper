import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
  FINISHED_GAME_SCHEMA_VERSION,
  isFinishedGame,
  isGameOver,
  summarizeGame,
  type FinishedGame,
  type Game,
} from '@/game'

import { useGameStore } from './game'
import { activePlayTime } from './playClock'

/**
 * localStorage key of the finished games (#14). Separate from the game and its undo history
 * (`torchkeeper.game*`): undo never touches it, and New game doesn't clear it.
 */
export const PAST_GAMES_STORAGE_KEY = 'torchkeeper.pastGames'

interface HistoryState {
  /** Newest first. */
  readonly games: readonly FinishedGame[]
  /** Adds a finished game, or replaces the entry with the same id. */
  record: (entry: FinishedGame) => void
  remove: (id: string) => void
  clear: () => void
}

function readGames(persisted: unknown): FinishedGame[] {
  const games =
    typeof persisted === 'object' && persisted !== null && 'games' in persisted
      ? persisted.games
      : []
  return Array.isArray(games) ? games.filter(isFinishedGame) : []
}

function sortNewestFirst(games: readonly FinishedGame[]): FinishedGame[] {
  return games.toSorted((a, b) => b.endedAt - a.endedAt)
}

export const useHistoryStore = create<HistoryState>()(
  persist(
    (set) => ({
      games: [],
      record: (entry) =>
        set((s) => ({
          games: sortNewestFirst([entry, ...s.games.filter((g) => g.id !== entry.id)]),
        })),
      remove: (id) => set((s) => ({ games: s.games.filter((g) => g.id !== id) })),
      clear: () => set({ games: [] }),
    }),
    {
      name: PAST_GAMES_STORAGE_KEY,
      version: FINISHED_GAME_SCHEMA_VERSION,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ games }) => ({ games }),
      // A newer version can't be read; start empty rather than crash.
      migrate: (persisted, version) =>
        version > FINISHED_GAME_SCHEMA_VERSION ? { games: [] } : { games: readGames(persisted) },
      merge: (persisted, current) => ({ ...current, games: sortNewestFirst(readGames(persisted)) }),
    },
  ),
)

/**
 * Keeps the history in step with the current game. The entry is keyed by the game's id:
 * - when the game ends, its stats are written, so there is never more than one entry per
 *   game;
 * - while it stays finished, its entry follows later changes (e.g. a counter tapped on the
 *   board after the end), but an entry removed by Clear history is not brought back;
 * - when Undo takes a finished game back into play, its entry is removed again, and a
 *   later ending writes it fresh.
 * A game abandoned with New game while still running is never recorded.
 */
function syncHistory(game: Game | null, before: Game | null) {
  if (!game || game === before) return
  const history = useHistoryStore.getState()
  const wasOver = before !== null && before.id === game.id && isGameOver(before)
  const entry = summarizeGame(game, activePlayTime(game.id))
  if (entry) {
    const existing = history.games.find((g) => g.id === game.id)
    const changed = !existing || JSON.stringify(existing) !== JSON.stringify(entry)
    if (!wasOver || (existing && changed)) history.record(entry)
  } else if (wasOver) {
    history.remove(game.id)
  }
}

let watching = false

/** Starts keeping the history in step with the game. Called once when the UI store loads. */
export function watchGameForHistory(): void {
  if (watching) return
  watching = true
  useGameStore.subscribe((state, prev) => syncHistory(state.game, prev.game))
}

export function usePastGames(): readonly FinishedGame[] {
  return useHistoryStore((s) => s.games)
}
