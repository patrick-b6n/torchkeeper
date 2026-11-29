import { Button } from '@/components/ui/button'
import { changeLocale, locales, useLocale, type Locale } from '@/i18n/locale'
import { m } from '@/paraglide/messages'

// Each language is named in itself, so it can be found whatever the current language is.
const LANGUAGE_NAMES: Record<Locale, () => string> = {
  en: m.language_en,
  de: m.language_de,
}

/** Language choice. A first version for #3; Settings (#15) builds on it. */
export function LanguageSwitcher() {
  const current = useLocale()

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 font-medium">{m.settings_language()}</legend>
      <div className="flex flex-wrap gap-2">
        {locales.map((locale) => (
          <Button
            key={locale}
            lang={locale}
            variant={locale === current ? 'default' : 'outline'}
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
