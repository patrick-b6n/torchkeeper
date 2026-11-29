import { create } from 'zustand'

import type { Game } from '@/game'
import type { Screen } from '@/screens/screens'

import { useGameStore } from './game'

/** The dev-only styleguide (#4) is a view too, but not a real screen. */
export type View = Screen | 'styleguide'

interface UiState {
  view: View
  setView: (view: View) => void
}

/** Where to land after a reload: back into a running game, onto its result, or setup. */
export function initialView(game: Game | null): View {
  if (!game) return 'setup'
  if (game.status === 'victory' || game.status === 'defeat') return 'end'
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
