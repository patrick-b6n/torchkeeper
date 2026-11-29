import { getLocale, type Locale } from '@/paraglide/runtime'

/** A game-data name or text in every UI language, e.g. `{ en: 'Rogue', de: 'Schurke' }`. */
export type Localized = Readonly<Record<Locale, string>>

/** Picks the text for the active locale (or the one given). */
export function localized(text: Localized, locale: Locale = getLocale()): string {
  return text[locale]
}
