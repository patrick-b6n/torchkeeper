import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** localStorage key of the user's settings. Not part of a game or its undo history. */
export const SETTINGS_STORAGE_KEY = 'torchkeeper.settings'

export interface Settings {
  /** Play a short sound when an event alert appears. Off by default (#1). */
  readonly sound: boolean
  /** Vibrate when an event alert appears, where the device supports it. */
  readonly vibration: boolean
}

export const DEFAULT_SETTINGS: Settings = { sound: false, vibration: true }

interface SettingsState extends Settings {
  set: (patch: Partial<Settings>) => void
}

/**
 * The user's settings. #10 reads sound and vibration for the event alerts; the settings
 * screen with the toggles comes with #15.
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
      partialize: ({ sound, vibration }): Settings => ({ sound, vibration }),
    },
  ),
)
