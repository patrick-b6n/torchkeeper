// Test stand-in for src/screens/lazyScreens.ts: the same screens, loaded eagerly, so tests
// that render <App /> don't have to wait for a lazy chunk.
export { EndScreen } from '@/screens/EndScreen'
export { GameScreen } from '@/screens/GameScreen'
export { HistoryScreen } from '@/screens/HistoryScreen'
export { SettingsScreen } from '@/screens/SettingsScreen'
export { SetupScreen } from '@/screens/SetupScreen'

export function preloadScreens(): void {}
