import { useSyncExternalStore } from 'react'

import {
  defineCustomClientStrategy,
  getLocale,
  isLocale,
  locales,
  setLocale as setParaglideLocale,
  type Locale,
} from '@/paraglide/runtime'

export { getLocale, locales, type Locale }

/** localStorage key that holds a language the user picked explicitly. */
export const LOCALE_STORAGE_KEY = 'torchkeeper.locale'

function readSavedLocale(): Locale | undefined {
  try {
    const saved = localStorage.getItem(LOCALE_STORAGE_KEY)
    return isLocale(saved) ? saved : undefined
  } catch {
    // Storage can be blocked (private mode, disabled site data).
    return undefined
  }
}

// Paraglide's built-in localStorage strategy also stores the locale it detects on first
// load, which would freeze the browser language forever. This strategy only reads;
// `changeLocale` is the one place that writes, so only a real choice is persisted.
defineCustomClientStrategy('custom-saved', {
  getLocale: readSavedLocale,
  setLocale: () => {},
})

const listeners = new Set<() => void>()

function syncDocumentLang(locale: Locale) {
  document.documentElement.lang = locale
}

/** Call once at startup, before the first render. */
export function initLocale() {
  syncDocumentLang(getLocale())
}

/** Switch the UI language without a reload and remember the choice. */
export function changeLocale(locale: Locale) {
  try {
    localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch {
    // Not persisted; the globalVariable strategy still holds it for this session.
  }
  // Resolves synchronously here: no async custom strategy and no reload.
  void setParaglideLocale(locale, { reload: false })
  syncDocumentLang(locale)
  for (const listener of listeners) listener()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * The active locale; re-renders the component when it changes. `App` calls it so the whole
 * tree re-renders on a switch. A component wrapped in `memo` must call it itself.
 */
export function useLocale(): Locale {
  return useSyncExternalStore(subscribe, getLocale)
}
