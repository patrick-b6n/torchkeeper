import { lazy, Suspense, useEffect, useRef } from 'react'

import { AppHeader } from '@/components/AppHeader'
import { PwaPrompt } from '@/components/PwaPrompt'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { useLocale } from '@/i18n/locale'
import { useScreenWakeLock } from '@/lib/wakeLock'
import {
  EndScreen,
  GameScreen,
  HistoryScreen,
  preloadScreens,
  SettingsScreen,
  SetupScreen,
} from '@/screens/lazyScreens'
import { useGame } from '@/store/game'
import { useSettingsStore } from '@/store/settings'
import { useUiStore, type View } from '@/store/ui'

// Dev-only styleguide (#4). `import.meta.env.DEV` is false in production builds, so the
// screen and its chunk are dropped there.
const Styleguide = import.meta.env.DEV ? lazy(() => import('@/screens/Styleguide')) : null

function Screen() {
  // Screen switching by state; no router. On load it follows the saved game.
  const view = useUiStore((s) => s.view)

  if (view === 'styleguide' && Styleguide) return <Styleguide />
  switch (view) {
    case 'game':
      return <GameScreen />
    case 'end':
      return <EndScreen />
    case 'history':
      return <HistoryScreen />
    case 'settings':
      return <SettingsScreen />
    default:
      return <SetupScreen />
  }
}

/**
 * After a screen change the button that caused it is often gone (Start game, See the
 * result), and the focus falls to the top of the page. Put it on the new screen's heading
 * instead (#18). Rendered inside the Suspense boundary, so it runs once the screen is there.
 */
function FocusScreenHeading({ view }: { view: View }) {
  const shown = useRef(view)
  useEffect(() => {
    if (shown.current === view) return
    shown.current = view
    const active = document.activeElement
    if (active && active !== document.body && active.isConnected) return
    const heading = document.querySelector<HTMLElement>('main h2')
    if (!heading) return
    heading.tabIndex = -1
    heading.focus()
  }, [view])
  return null
}

export default function App() {
  // Subscribing here re-renders the whole tree when the language changes.
  useLocale()
  // Keep the screen on while a game is running and the setting allows it (#15).
  const keepAwake = useSettingsStore((s) => s.keepAwake)
  const playing = useGame()?.status === 'playing'
  useScreenWakeLock(keepAwake && playing)
  const view = useUiStore((s) => s.view)
  useEffect(preloadScreens, [])

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <ArtSlot name="background" className="fixed inset-0 -z-10" />
      <AppHeader showStyleguide={Styleguide !== null} />
      <main className="flex flex-1 flex-col">
        <Suspense fallback={null}>
          <Screen />
          <FocusScreenHeading view={view} />
        </Suspense>
      </main>
      <PwaPrompt />
    </div>
  )
}
