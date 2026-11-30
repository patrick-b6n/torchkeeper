import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { changeLocale } from '@/i18n/locale'
import { undo, useGameStore } from '@/store/game'
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, useSettingsStore } from '@/store/settings'
import { useUiStore } from '@/store/ui'

const TWO = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }

/** A fake Screen Wake Lock that records requests and releases. */
function fakeWakeLock() {
  type Sentinel = { released: boolean; release: () => Promise<void> }
  const log: string[] = []
  const sentinels: Sentinel[] = []
  const wakeLock = {
    request: vi.fn<() => Promise<Sentinel>>(async () => {
      log.push('request')
      const s: Sentinel = {
        released: false,
        release: async () => {
          s.released = true
          log.push('release')
        },
      }
      sentinels.push(s)
      return s
    }),
  }
  Object.defineProperty(navigator, 'wakeLock', { value: wakeLock, configurable: true })
  return { log, sentinels }
}

function openSettings() {
  act(() => useUiStore.getState().setView('settings'))
}

const toggle = (name: string) => screen.getByRole('switch', { name })

beforeEach(() => {
  useSettingsStore.setState(DEFAULT_SETTINGS)
})

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  Reflect.deleteProperty(navigator, 'wakeLock')
  changeLocale('en')
  localStorage.clear()
})

describe('settings screen', () => {
  it('shows the defaults: sound off, vibration on, keep screen awake on', () => {
    render(<App />)
    openSettings()
    expect(screen.getByRole('heading', { level: 2, name: 'Settings' })).toBeInTheDocument()
    expect(toggle('Sound')).toHaveAttribute('aria-checked', 'false')
    expect(toggle('Vibration')).toHaveAttribute('aria-checked', 'true')
    expect(toggle('Keep screen awake')).toHaveAttribute('aria-checked', 'true')
    for (const name of ['Sound', 'Vibration', 'Keep screen awake']) {
      expect(toggle(name)).toHaveClass('min-h-tap')
    }
    expect(screen.getByText(/not affiliated with or endorsed by Gamelyn Games/)).toBeVisible()
  })

  it('saves every toggle right away, outside the game and its undo history', async () => {
    const user = userEvent.setup()
    act(() => useGameStore.getState().startGame(TWO))
    render(<App />)
    openSettings()
    const steps = useGameStore.temporal.getState().pastStates.length

    await user.click(toggle('Sound'))
    await user.click(toggle('Vibration'))
    await user.click(toggle('Keep screen awake'))

    expect(toggle('Sound')).toHaveAttribute('aria-checked', 'true')
    expect(within(toggle('Sound')).getByText('On')).toBeInTheDocument()
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)!).state).toEqual({
      sound: true,
      vibration: false,
      keepAwake: false,
    })
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(steps)
    act(() => undo())
    expect(useSettingsStore.getState().sound).toBe(true)
  })

  it('New game asks first when a game is running, and goes straight to setup when not', async () => {
    const user = userEvent.setup()
    render(<App />)
    openSettings()
    expect(screen.getByText('No game is running.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'New game' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Setup' })).toBeInTheDocument()

    act(() => useGameStore.getState().startGame(TWO))
    openSettings()
    await user.click(screen.getByRole('button', { name: 'New game' }))
    await user.click(screen.getByRole('button', { name: 'Delete and start over' }))
    expect(useGameStore.getState().game).toBeNull()
    expect(screen.getByRole('heading', { level: 2, name: 'Setup' })).toBeInTheDocument()
  })

  it('switches the language mid-game and keeps the game', async () => {
    const user = userEvent.setup()
    act(() => useGameStore.getState().startGame(TWO))
    render(<App />)
    openSettings()
    await user.click(screen.getByRole('button', { name: 'Deutsch' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Einstellungen' })).toBeInTheDocument()
    expect(toggle('Ton')).toHaveAttribute('aria-checked', 'false')
    expect(useGameStore.getState().game).not.toBeNull()
  })
})

describe('screen wake lock', () => {
  it('is held while a game is running and released when the setting is turned off', async () => {
    const { log, sentinels } = fakeWakeLock()
    const user = userEvent.setup()
    render(<App />)
    expect(log).toEqual([])

    await act(async () => useGameStore.getState().startGame(TWO))
    expect(log).toEqual(['request'])

    openSettings()
    await user.click(toggle('Keep screen awake'))
    expect(log).toEqual(['request', 'release'])
    expect(sentinels[0]!.released).toBe(true)

    await user.click(toggle('Keep screen awake'))
    expect(log).toEqual(['request', 'release', 'request'])
  })

  it('is requested again when the page becomes visible after the browser dropped it', async () => {
    const { log, sentinels } = fakeWakeLock()
    act(() => useGameStore.getState().startGame(TWO))
    render(<App />)
    await act(async () => {})
    expect(log).toEqual(['request'])

    // The browser releases the lock when the tab is hidden.
    sentinels[0]!.released = true
    await act(async () => document.dispatchEvent(new Event('visibilitychange')))
    expect(log).toEqual(['request', 'request'])
  })

  it('is released when the game ends and is not held without a game', async () => {
    const { log } = fakeWakeLock()
    act(() => useGameStore.getState().startGame(TWO))
    render(<App />)
    await act(async () => {})
    await act(async () => useGameStore.getState().clearGame())
    expect(log).toEqual(['request', 'release'])
  })

  it('fails quietly when the browser has no wake lock or refuses it', async () => {
    render(<App />)
    await act(async () => useGameStore.getState().startGame(TWO))
    openSettings()
    expect(screen.getByText("This browser can't keep the screen awake.")).toBeInTheDocument()

    Object.defineProperty(navigator, 'wakeLock', {
      value: {
        request: vi.fn<() => Promise<never>>(() => Promise.reject(new Error('NotAllowedError'))),
      },
      configurable: true,
    })
    act(() => useSettingsStore.getState().set({ keepAwake: false }))
    await act(async () => useSettingsStore.getState().set({ keepAwake: true }))
    expect(screen.getByRole('heading', { level: 2, name: 'Settings' })).toBeInTheDocument()
  })
})
