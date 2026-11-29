import { useState } from 'react'

import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { Button } from '@/components/ui/button'
import { useLocale } from '@/i18n/locale'
import { m } from '@/paraglide/messages'
import { PlaceholderScreen } from '@/screens/PlaceholderScreen'
import { SCREEN_LABELS, SCREENS, type Screen } from '@/screens/screens'

export default function App() {
  // Subscribing here re-renders the whole tree when the language changes.
  useLocale()
  // Screen switching by state; no router. Moves into the store in #6.
  const [screen, setScreen] = useState<Screen>('setup')

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center gap-2 border-b p-4">
        <h1 className="mr-auto text-2xl font-bold">{m.app_title()}</h1>
        <nav aria-label={m.nav_label()} className="flex flex-wrap gap-2">
          {SCREENS.map((s) => (
            <Button
              key={s}
              variant={s === screen ? 'default' : 'outline'}
              aria-current={s === screen ? 'page' : undefined}
              onClick={() => setScreen(s)}
            >
              {SCREEN_LABELS[s]()}
            </Button>
          ))}
        </nav>
      </header>
      <main className="flex flex-1 flex-col">
        <PlaceholderScreen screen={screen}>
          {screen === 'settings' && <LanguageSwitcher />}
        </PlaceholderScreen>
      </main>
    </div>
  )
}
