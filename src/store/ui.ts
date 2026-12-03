import { create } from 'zustand'

import { isGameOver, type Game } from '@/game'
import type { Screen } from '@/screens/screens'

import { useGameStore } from './game'
import { watchGameForHistory } from './history'
import { watchPlayClock } from './playClock'

/** The dev-only styleguide (#4) is a view too, but not a real screen. */
export type View = Screen | 'styleguide'

interface UiState {
  view: View
  setView: (view: View) => void
}

/** Where to land after a reload: back into a running game, onto its result, or setup. */
export function initialView(game: Game | null): View {
  if (!game) return 'setup'
  if (isGameOver(game)) return 'end'
  return 'game'
}

/**
 * UI navigation (no router: screens switch by state). Not saved and not part of the
 * undo history; on load it follows the saved game.
 */
export const useUiStore = create<UiState>()((set) => ({
  view: initialView(useGameStore.getState().game),
  setView: (view) => set({ view }),
}))

// Play time counts only while the app is visible (#22). Before the history, so a game that
// just ended is stopped before its entry is written.
watchPlayClock()
// Finished games are written to the history from the start (#14).
watchGameForHistory()

// Undo on the end screen (#14) takes a finished game back into play: follow it to the board.
useGameStore.subscribe((state, prev) => {
  const now = state.game
  const before = prev.game
  if (!now || !before || now.id !== before.id) return
  if (isGameOver(before) && !isGameOver(now) && useUiStore.getState().view === 'end') {
    useUiStore.getState().setView('game')
  }
})
