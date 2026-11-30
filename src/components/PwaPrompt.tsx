import { RefreshCw, WifiOff, X } from 'lucide-react'
import { useEffect } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

import { Button } from '@/components/ui/button'
import { m } from '@/paraglide/messages'

/** How often an open app asks the server for a new version. */
const UPDATE_CHECK_MS = 60 * 60 * 1000
/** The "ready offline" note is only news once; it goes away on its own. */
const OFFLINE_READY_MS = 8000

const CARD =
  'pointer-events-auto flex w-full max-w-md flex-wrap items-center gap-3 rounded-lg border-2 border-wood-900 bg-stone-900/95 p-3 text-parchment-100 shadow-[0_8px_24px_rgb(0_0_0/0.6)] backdrop-blur-sm'

/**
 * Registers the service worker (production builds only) and shows "Update available" when
 * a new version is waiting, plus a short note once the app is ready to work offline (#15).
 * Nothing updates by itself: Reload swaps to the new version, Later keeps the current one.
 */
export function PwaPrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (!registration) return
      setInterval(() => {
        if (navigator.onLine && !registration.installing) void registration.update()
      }, UPDATE_CHECK_MS)
    },
  })

  useEffect(() => {
    if (!offlineReady) return undefined
    const timer = setTimeout(() => setOfflineReady(false), OFFLINE_READY_MS)
    return () => clearTimeout(timer)
  }, [offlineReady, setOfflineReady])

  return (
    <output className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {needRefresh ? (
        <div className={CARD}>
          <RefreshCw aria-hidden className="size-6 shrink-0 text-torch-300" />
          <p className="min-w-0 flex-1">
            <span className="block font-bold">{m.pwa_update_title()}</span>
            <span className="block text-sm text-stone-300">{m.pwa_update_body()}</span>
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setNeedRefresh(false)}>
              {m.pwa_update_later()}
            </Button>
            <Button onClick={() => void updateServiceWorker(true)}>{m.pwa_update_reload()}</Button>
          </div>
        </div>
      ) : offlineReady ? (
        <div className={CARD}>
          <WifiOff aria-hidden className="size-6 shrink-0 text-torch-300" />
          <p className="min-w-0 flex-1">{m.pwa_offline_ready()}</p>
          <Button
            variant="ghost"
            size="icon"
            aria-label={m.pwa_dismiss()}
            onClick={() => setOfflineReady(false)}
          >
            <X aria-hidden />
          </Button>
        </div>
      ) : null}
    </output>
  )
}
