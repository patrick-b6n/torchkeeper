import type { ReactNode } from 'react'

import { NewGameButton } from '@/components/game/GameControls'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { SettingSwitch } from '@/components/settings/SettingSwitch'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { canVibrate, chime, VIBRATION_PATTERN } from '@/lib/alertFeedback'
import { wakeLockSupported } from '@/lib/wakeLock'
import { m } from '@/paraglide/messages'
import { useGame } from '@/store/game'
import { useSettingsStore } from '@/store/settings'
import { useUiStore } from '@/store/ui'

import { SCREEN_LABELS } from './screens'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Panel title={<h3>{title}</h3>} className="w-full">
      {children}
    </Panel>
  )
}

/** Plays the chime or buzzes once when a feedback setting is turned on, as a preview. */
function preview(kind: 'sound' | 'vibration'): void {
  try {
    if (kind === 'sound') chime()
    else if (canVibrate()) navigator.vibrate(VIBRATION_PATTERN)
  } catch {
    // A preview is a nice-to-have.
  }
}

/**
 * Settings (#15). Every change is saved right away on its own localStorage key, so it is
 * never part of a game or its undo history.
 */
export function SettingsScreen() {
  const sound = useSettingsStore((s) => s.sound)
  const vibration = useSettingsStore((s) => s.vibration)
  const keepAwake = useSettingsStore((s) => s.keepAwake)
  const set = useSettingsStore((s) => s.set)
  const game = useGame()
  const setView = useUiStore((s) => s.setView)

  return (
    <div className="flex flex-1 flex-col items-center px-3 pt-8 pb-8 lg:px-4">
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <h2 id="screen-title" className="font-banner text-3xl font-bold text-torch-300 uppercase">
          {SCREEN_LABELS.settings()}
        </h2>

        <Section title={m.settings_language()}>
          <LanguageSwitcher hideLegend />
        </Section>

        <Section title={m.settings_feedback_title()}>
          <div className="flex flex-col divide-y-2 divide-wood-900/20">
            <SettingSwitch
              label={m.settings_sound()}
              hint={m.settings_sound_hint()}
              checked={sound}
              onCheckedChange={(on) => {
                set({ sound: on })
                if (on) preview('sound')
              }}
            />
            <SettingSwitch
              label={m.settings_vibration()}
              hint={m.settings_vibration_hint()}
              note={canVibrate() ? undefined : m.settings_vibration_unsupported()}
              checked={vibration}
              onCheckedChange={(on) => {
                set({ vibration: on })
                if (on) preview('vibration')
              }}
            />
            <SettingSwitch
              label={m.settings_keep_awake()}
              hint={m.settings_keep_awake_hint()}
              note={wakeLockSupported() ? undefined : m.settings_keep_awake_unsupported()}
              checked={keepAwake}
              onCheckedChange={(on) => set({ keepAwake: on })}
            />
          </div>
          <p className="text-sm text-ink-muted">{m.settings_saved_note()}</p>
        </Section>

        <Section title={m.settings_game_title()}>
          {game ? (
            <>
              <p className="text-ink">{m.settings_new_game_hint()}</p>
              <NewGameButton variant="wood" className="self-start" />
            </>
          ) : (
            <>
              <p className="text-ink">{m.settings_no_game_hint()}</p>
              <Button variant="wood" className="self-start" onClick={() => setView('setup')}>
                {m.game_new()}
              </Button>
            </>
          )}
        </Section>

        <Section title={m.settings_about_title()}>
          <p className="text-ink">{m.settings_about_fan()}</p>
          <p className="text-ink">{m.settings_about_offline()}</p>
        </Section>
      </div>
    </div>
  )
}
