import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import type { Game } from '@/game'

import { useGameStore } from './game'

/**
 * localStorage key of the play clock (#22). Separate from the game and its undo history:
 * Undo must never take play time back.
 */
export const PLAY_CLOCK_STORAGE_KEY = 'torchkeeper.playClock'

/** How often a running clock is saved, so a crash loses at most this much play time. */
export const PLAY_CLOCK_SAVE_INTERVAL = 15_000

interface PlayClock {
  /** The game the clock belongs to. */
  readonly gameId: string | null
  /**
   * Milliseconds the game was running while the app was visible, as last saved. `null` for
   * a game started before the clock existed: its play time stays wall-clock time.
   */
  readonly activeMs: number | null
}

const EMPTY: PlayClock = { gameId: null, activeMs: null }

function readClock(persisted: unknown): PlayClock {
  if (typeof persisted !== 'object' || persisted === null) return EMPTY
  const gameId = 'gameId' in persisted ? persisted.gameId : null
  const activeMs = 'activeMs' in persisted ? persisted.activeMs : null
  if (typeof gameId !== 'string') return EMPTY
  const valid = typeof activeMs === 'number' && Number.isFinite(activeMs) && activeMs >= 0
  return { gameId, activeMs: valid ? activeMs : null }
}

export const usePlayClockStore = create<PlayClock>()(
  persist(() => EMPTY, {
    name: PLAY_CLOCK_STORAGE_KEY,
    version: 1,
    storage: createJSONStorage(() => localStorage),
    merge: (persisted, current) => ({ ...current, ...readClock(persisted) }),
  }),
)

/** When the running stretch began (epoch ms), or `null` while the clock is stopped. Not saved. */
let runningSince: number | null = null

/**
 * Active play time of a game in milliseconds, the running stretch included. `null` when the
 * clock doesn't know the game (it started before the clock existed).
 */
export function activePlayTime(gameId: string, now = Date.now()): number | null {
  const { gameId: id, activeMs } = usePlayClockStore.getState()
  if (id !== gameId || activeMs === null) return null
  return activeMs + (runningSince === null ? 0 : Math.max(0, now - runningSince))
}

/** The saved active play time of a game, for rendering. Exact once the game has ended. */
export function useActivePlayTime(gameId: string | undefined): number | null {
  return usePlayClockStore((s) => (gameId !== undefined && s.gameId === gameId ? s.activeMs : null))
}

/** Adds the running stretch to the saved time; the stretch goes on from `now`. */
function flush(now: number) {
  if (runningSince === null) return
  const { activeMs } = usePlayClockStore.getState()
  if (activeMs !== null) {
    usePlayClockStore.setState({ activeMs: activeMs + Math.max(0, now - runningSince) })
  }
  runningSince = now
}

function shouldRun(game: Game | null): boolean {
  const clock = usePlayClockStore.getState()
  return (
    game?.status === 'playing' &&
    clock.gameId === game.id &&
    clock.activeMs !== null &&
    document.visibilityState === 'visible'
  )
}

/** Saves the running stretch, then starts or stops the clock to match the game and the page. */
function update(now = Date.now()) {
  flush(now)
  runningSince = shouldRun(useGameStore.getState().game) ? now : null
}

let stopWatching: (() => void) | null = null

/**
 * Starts the play clock (#22). It runs only while a game is being played and the app is
 * visible, so a closed tab or a locked tablet adds nothing. Called once when the UI store
 * loads, before the history watcher, so a game that just ended is stopped and saved before
 * its history entry is written.
 */
export function watchPlayClock(): void {
  if (stopWatching) return

  // A saved game the clock doesn't know started before the clock existed.
  const loaded = useGameStore.getState().game
  if (loaded && usePlayClockStore.getState().gameId !== loaded.id) {
    usePlayClockStore.setState({ gameId: loaded.id, activeMs: null })
  }

  const unsubscribe = useGameStore.subscribe((state, prev) => {
    const game = state.game
    if (game && game.id !== prev.game?.id && game.id !== usePlayClockStore.getState().gameId) {
      // A new game: start counting from zero.
      runningSince = null
      usePlayClockStore.setState({ gameId: game.id, activeMs: 0 })
    }
    update()
  })
  const onChange = () => update()
  document.addEventListener('visibilitychange', onChange)
  window.addEventListener('pagehide', onChange)
  const timer = setInterval(onChange, PLAY_CLOCK_SAVE_INTERVAL)
  stopWatching = () => {
    unsubscribe()
    document.removeEventListener('visibilitychange', onChange)
    window.removeEventListener('pagehide', onChange)
    clearInterval(timer)
  }
  update()
}

/** Saves the running stretch and stops watching, like closing the page. For tests. */
export function unwatchPlayClock(): void {
  update()
  runningSince = null
  stopWatching?.()
  stopWatching = null
}
