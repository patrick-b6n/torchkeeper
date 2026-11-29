import { lazy, Suspense } from 'react'

import { TorchIcon } from '@/components/icons/icons'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { ArtSlot } from '@/components/theme/ArtSlot'
import { Button } from '@/components/ui/button'
import { useLocale } from '@/i18n/locale'
import { m } from '@/paraglide/messages'
import { GameScreen } from '@/screens/GameScreen'
import { PlaceholderScreen } from '@/screens/PlaceholderScreen'
import { SCREEN_LABELS, SCREENS } from '@/screens/screens'
import { useUiStore } from '@/store/ui'

// Dev-only styleguide (#4). `import.meta.env.DEV` is false in production builds, so the
// screen and its chunk are dropped there.
const Styleguide = import.meta.env.DEV ? lazy(() => import('@/screens/Styleguide')) : null
// Dev-only shortcut into a game until the setup screen exists (#7).
const StartSampleGameButton = import.meta.env.DEV
  ? lazy(() =>
      import('@/screens/dev/StoreSandbox').then((mod) => ({ default: mod.StartSampleGameButton })),
    )
  : null

export default function App() {
  // Subscribing here re-renders the whole tree when the language changes.
  useLocale()
  // Screen switching by state; no router. On load it follows the saved game.
  const view = useUiStore((s) => s.view)
  const setView = useUiStore((s) => s.setView)

  return (
    <div className="relative isolate flex min-h-dvh flex-col">
      <ArtSlot name="background" className="fixed inset-0 -z-10" />
      <header className="flex flex-wrap items-center gap-3 border-b-4 border-wood-900 bg-stone-950/70 p-3 shadow-[0_4px_16px_rgb(0_0_0/0.5)] backdrop-blur-sm">
        <h1 className="mr-auto flex items-center gap-2 text-2xl font-black text-torch-300 sm:text-3xl">
          <TorchIcon className="size-9 animate-flicker" />
          {m.app_title()}
        </h1>
        <nav aria-label={m.nav_label()} className="flex flex-wrap gap-2">
          {SCREENS.map((s) => (
            <Button
              key={s}
              variant={s === view ? 'default' : 'outline'}
              aria-current={s === view ? 'page' : undefined}
              onClick={() => setView(s)}
            >
              {SCREEN_LABELS[s]()}
            </Button>
          ))}
          {Styleguide && (
            <Button
              variant={view === 'styleguide' ? 'default' : 'ghost'}
              aria-current={view === 'styleguide' ? 'page' : undefined}
              onClick={() => setView('styleguide')}
            >
              {m.screen_styleguide()}
            </Button>
          )}
        </nav>
      </header>
      <main className="flex flex-1 flex-col">
        {view === 'styleguide' && Styleguide ? (
          <Suspense fallback={null}>
            <Styleguide />
          </Suspense>
        ) : view === 'game' ? (
          <GameScreen />
        ) : (
          <PlaceholderScreen screen={view === 'styleguide' ? 'setup' : view}>
            {view === 'settings' && <LanguageSwitcher />}
            {view === 'setup' && StartSampleGameButton && (
              <Suspense fallback={null}>
                <StartSampleGameButton />
              </Suspense>
            )}
          </PlaceholderScreen>
        )}
      </main>
    </div>
  )
}
