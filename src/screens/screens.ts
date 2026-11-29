import { m } from '@/paraglide/messages'

/** All top-level screens. There is no router: `App` switches between them by state. */
export const SCREENS = ['setup', 'game', 'end', 'settings', 'history', 'torchEditor'] as const

export type Screen = (typeof SCREENS)[number]

/** Message functions, not strings, so a label always reads the active locale. */
export const SCREEN_LABELS: Record<Screen, () => string> = {
  setup: m.screen_setup,
  game: m.screen_game,
  end: m.screen_end,
  settings: m.screen_settings,
  history: m.screen_history,
  torchEditor: m.screen_torch_editor,
}
