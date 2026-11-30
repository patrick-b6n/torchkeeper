import { useEffect } from 'react'

/** Whether this browser offers the Screen Wake Lock API. */
export function wakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator
}

/**
 * Keeps the screen on while `active` (#15). The browser drops the lock whenever the page is
 * hidden, so it is requested again on `visibilitychange`. Turning `active` off releases it.
 * Fails quietly where the API is missing or the request is refused.
 */
export function useScreenWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !wakeLockSupported()) return undefined

    let sentinel: WakeLockSentinel | null = null
    let pending = false
    let stopped = false

    const acquire = async () => {
      if (stopped || pending || document.visibilityState !== 'visible') return
      if (sentinel && !sentinel.released) return
      pending = true
      try {
        const lock = await navigator.wakeLock.request('screen')
        if (stopped) await lock.release()
        else sentinel = lock
      } catch {
        // Refused (battery saver, not allowed, page hidden) or unsupported: keep playing.
      } finally {
        pending = false
      }
    }

    const onVisibilityChange = () => void acquire()
    void acquire()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      sentinel?.release().catch(() => {})
      sentinel = null
    }
  }, [active])
}
