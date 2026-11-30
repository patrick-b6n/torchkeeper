import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** localStorage key of the user's settings. Not part of a game or its undo history. */
export const SETTINGS_STORAGE_KEY = 'torchkeeper.settings'

export interface Settings {
  /** Play a short sound when an event alert appears. Off by default (#1). */
  readonly sound: boolean
  /** Vibrate when an event alert appears, where the device supports it. */
  readonly vibration: boolean
  /** Hold a Screen Wake Lock while a game is running (#15). On by default. */
  readonly keepAwake: boolean
}

export const DEFAULT_SETTINGS: Settings = { sound: false, vibration: true, keepAwake: true }

interface SettingsState extends Settings {
  set: (patch: Partial<Settings>) => void
}

/**
 * The user's settings, changed on the Settings screen (#15). Saved on their own key, so
 * they are not part of a game or its undo history. Settings saved before a new one was
 * added load fine: persist merges the saved values over the defaults.
 */
export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      set: (patch) => set(patch),
    }),
    {
      name: SETTINGS_STORAGE_KEY,
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: ({ sound, vibration, keepAwake }): Settings => ({ sound, vibration, keepAwake }),
    },
  ),
)
