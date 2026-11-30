import { lazy, Suspense } from 'react'

import { AppHeader } from '@/components/AppHeader'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { useLocale } from '@/i18n/locale'
import { EndScreen } from '@/screens/EndScreen'
import { GameScreen } from '@/screens/GameScreen'
import { HistoryScreen } from '@/screens/HistoryScreen'
import { PlaceholderScreen } from '@/screens/PlaceholderScreen'
import { SetupScreen } from '@/screens/SetupScreen'
import { useUiStore } from '@/store/ui'

// Dev-only styleguide (#4). `import.meta.env.DEV` is false in production builds, so the
// screen and its chunk are dropped there.
const Styleguide = import.meta.env.DEV ? lazy(() => import('@/screens/Styleguide')) : null

export default function App() {
  // Subscribing here re-renders the whole tree when the language changes.
  useLocale()
  // Screen switching by state; no router. On load it follows the saved game.
  const view = useUiStore((s) => s.view)

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <ArtSlot name="background" className="fixed inset-0 -z-10" />
      <AppHeader showStyleguide={Styleguide !== null} />
      <main className="flex flex-1 flex-col">
        {view === 'styleguide' && Styleguide ? (
          <Suspense fallback={null}>
            <Styleguide />
          </Suspense>
        ) : view === 'game' ? (
          <GameScreen />
        ) : view === 'end' ? (
          <EndScreen />
        ) : view === 'history' ? (
          <HistoryScreen />
        ) : view === 'setup' || view === 'styleguide' ? (
          <SetupScreen />
        ) : (
          <PlaceholderScreen screen={view}>
            {view === 'settings' && <LanguageSwitcher />}
          </PlaceholderScreen>
        )}
      </main>
    </div>
  )
}
