import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { changeLocale, getLocale, initLocale, LOCALE_STORAGE_KEY } from '@/i18n/locale'
import { localized } from '@/i18n/localized'
import { extractLocaleFromNavigator } from '@/paraglide/runtime'

function mockLanguages(languages: string[]) {
  vi.spyOn(navigator, 'languages', 'get').mockReturnValue(languages)
}

afterEach(() => {
  changeLocale('en')
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('locale detection', () => {
  it.each([
    [['de-DE'], 'de'],
    [['de-AT', 'en'], 'de'],
    [['en-US'], 'en'],
    [['fr-FR'], undefined],
  ])('maps browser languages %j to %s', (languages, expected) => {
    mockLanguages(languages)
    expect(extractLocaleFromNavigator()).toBe(expected)
  })

  it('uses the browser language on first load without saving it', async () => {
    vi.resetModules()
    mockLanguages(['de-CH', 'en'])
    const fresh = await import('@/i18n/locale')

    fresh.initLocale()

    expect(fresh.getLocale()).toBe('de')
    expect(document.documentElement.lang).toBe('de')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBeNull()
  })
})

describe('changeLocale', () => {
  it('switches the whole UI immediately and keeps the current screen', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Settings' }))
    await user.click(screen.getByRole('button', { name: 'Deutsch' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Einstellungen' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Menü' }))
    expect(screen.getByRole('menuitemradio', { name: 'Vorbereitung' })).toBeInTheDocument()
    expect(screen.getByRole('menuitemradio', { name: 'Einstellungen' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    await user.keyboard('{Escape}')
    expect(screen.getByRole('switch', { name: 'Bildschirm wach halten' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Deutsch' })).toHaveAttribute('aria-pressed', 'true')

    await user.click(screen.getByRole('button', { name: 'English' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Settings' })).toBeInTheDocument()
  })

  it('keeps <html lang> in sync and persists the choice', () => {
    initLocale()
    expect(document.documentElement.lang).toBe('en')

    changeLocale('de')

    expect(getLocale()).toBe('de')
    expect(document.documentElement.lang).toBe('de')
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe('de')
  })

  it('prefers a saved choice and ignores an invalid saved value', () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, 'de')
    expect(getLocale()).toBe('de')

    localStorage.setItem(LOCALE_STORAGE_KEY, 'xx')
    expect(() => getLocale()).not.toThrow()
  })
})

describe('localized', () => {
  const name = { en: 'Rogue', de: 'Schurke' }

  it('picks the active locale', () => {
    expect(localized(name)).toBe('Rogue')
    changeLocale('de')
    expect(localized(name)).toBe('Schurke')
  })

  it('accepts an explicit locale', () => {
    expect(localized(name, 'de')).toBe('Schurke')
  })
})
