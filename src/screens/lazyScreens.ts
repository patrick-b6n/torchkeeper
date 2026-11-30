import { lazy, type ComponentType } from 'react'

// Screens load as their own chunks (#15), so the first paint only waits for the screen it
// shows. The service worker precaches every chunk, so switching screens offline still works.
// Tests swap this module for eager imports (src/test/setup.ts).

/** A lazy screen whose chunk can also be fetched ahead of time. */
function lazyScreen<T extends ComponentType>(load: () => Promise<T>) {
  let loading: Promise<{ default: T }> | undefined
  const preload = () => (loading ??= load().then((component) => ({ default: component })))
  return Object.assign(lazy(preload), { preload })
}

export const SetupScreen = lazyScreen(() => import('./SetupScreen').then((s) => s.SetupScreen))
export const GameScreen = lazyScreen(() => import('./GameScreen').then((s) => s.GameScreen))
export const EndScreen = lazyScreen(() => import('./EndScreen').then((s) => s.EndScreen))
export const HistoryScreen = lazyScreen(() =>
  import('./HistoryScreen').then((s) => s.HistoryScreen),
)
export const SettingsScreen = lazyScreen(() =>
  import('./SettingsScreen').then((s) => s.SettingsScreen),
)

function preloadAll(): void {
  for (const screen of [SetupScreen, GameScreen, EndScreen, HistoryScreen, SettingsScreen]) {
    screen.preload().catch(() => {
      // Offline before the service worker cached it: the screen loads when it is opened.
    })
  }
}

/**
 * Fetches the other screens once the browser is idle, so the first switch to one of them
 * doesn't flash an empty page while its chunk loads.
 */
export function preloadScreens(): void {
  if ('requestIdleCallback' in globalThis) requestIdleCallback(preloadAll, { timeout: 3000 })
  else setTimeout(preloadAll, 1000)
}
