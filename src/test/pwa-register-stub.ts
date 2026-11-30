import { useState } from 'react'
import type { useRegisterSW as UseRegisterSW } from 'virtual:pwa-register/react'

/** Test stand-in for `virtual:pwa-register/react`: no service worker, nothing to update. */
export const useRegisterSW: typeof UseRegisterSW = () => ({
  needRefresh: useState(false),
  offlineReady: useState(false),
  updateServiceWorker: () => Promise.resolve(),
})
