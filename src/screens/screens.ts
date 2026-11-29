/** All top-level screens. There is no router: `App` switches between them by state. */
export const SCREENS = ['setup', 'game', 'end', 'settings', 'history', 'torchEditor'] as const

export type Screen = (typeof SCREENS)[number]

export const SCREEN_LABELS: Record<Screen, string> = {
  setup: 'Setup',
  game: 'Game',
  end: 'End',
  settings: 'Settings',
  history: 'History',
  torchEditor: 'Torch editor',
}
