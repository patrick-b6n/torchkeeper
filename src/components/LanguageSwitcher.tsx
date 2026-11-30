import { Button } from '@/components/ui/button'
import { changeLocale, locales, useLocale, type Locale } from '@/i18n/locale'
import { m } from '@/paraglide/messages'

// Each language is named in itself, so it can be found whatever the current language is.
const LANGUAGE_NAMES: Record<Locale, () => string> = {
  en: m.language_en,
  de: m.language_de,
}

/**
 * Language choice (#3), on the Settings screen. `hideLegend` keeps the legend for screen
 * readers only, where a panel banner already shows the same title.
 */
export function LanguageSwitcher({ hideLegend = false }: { hideLegend?: boolean }) {
  const current = useLocale()

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className={hideLegend ? 'sr-only' : 'mb-2 font-medium'}>
        {m.settings_language()}
      </legend>
      <div className="flex flex-wrap gap-2">
        {locales.map((locale) => (
          <Button
            key={locale}
            lang={locale}
            variant={locale === current ? 'default' : 'wood'}
            aria-pressed={locale === current}
            onClick={() => changeLocale(locale)}
          >
            {LANGUAGE_NAMES[locale]()}
          </Button>
        ))}
      </div>
    </fieldset>
  )
}
