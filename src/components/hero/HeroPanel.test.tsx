import { act, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'

import App from '@/App'
import type { GameSetup } from '@/game'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

const SETUP: GameSetup = {
  seats: [{ heroId: 'sir-lanon', playerName: 'Ann' }, { heroId: 'gerrund' }],
}

function startGame(setup: GameSetup = SETUP) {
  act(() => {
    useGameStore.getState().startGame(setup)
    useUiStore.getState().setView('game')
  })
}

function hero(name: string) {
  return screen.getByRole('region', { name })
}

function counter(panel: HTMLElement, label: 'Health' | 'Focus') {
  return within(panel).getByRole('group', { name: label })
}

/** The number shown between the buttons, e.g. "7 / of 8" (the "of" is for screen readers). */
function value(panel: HTMLElement, label: 'Health' | 'Focus') {
  return counter(panel, label).querySelector('output')!
}

async function tap(user: UserEvent, panel: HTMLElement, name: string, times = 1) {
  const button = within(panel).getByRole('button', { name })
  for (let i = 0; i < times; i++) await user.click(button)
}

const steps = () => useGameStore.temporal.getState().pastStates.length
const announcement = () =>
  within(screen.getByRole('region', { name: 'Heroes' })).getByText(
    (_, el) => el?.getAttribute('aria-atomic') === 'true',
  )

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('hero panel', () => {
  it('shows the player in the banner, class, stats and the ability behind the spell button', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const lanon = hero('Sir Lanon by Ann')

    expect(within(lanon).getByText('Human Paladin')).toBeInTheDocument()
    expect(within(lanon).queryByText(/Played by/)).not.toBeInTheDocument()
    expect(value(lanon, 'Health')).toHaveTextContent('8 / of 8')
    expect(value(lanon, 'Focus')).toHaveTextContent('5 / of 5')

    const stats = within(lanon).getByRole('list', { name: 'Stats' })
    expect(stats).toHaveTextContent('Speed3Defense5Strength dice3Agility dice1Intelligence dice2')

    expect(within(lanon).queryByText('Divine Might')).not.toBeInTheDocument()
    await user.click(
      within(lanon).getByRole('button', { name: 'Ability of Sir Lanon: Divine Might' }),
    )
    const ability = screen.getByRole('dialog', { name: 'Sir Lanon' })
    expect(ability).toHaveTextContent('Divine Might')
    expect(ability).toHaveTextContent('Check: Intelligence dice, 4 or higher')
    expect(ability).toHaveTextContent('Melee attack with +2.')
  })

  it('±1 is clamped to 0..max: the buttons stop at the ends', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const gerrund = hero('Gerrund the Blue')

    expect(within(gerrund).getByRole('button', { name: '+1 Health' })).toBeDisabled()
    expect(within(gerrund).getByRole('button', { name: '+1 Focus' })).toBeDisabled()

    await tap(user, gerrund, '−1 Focus', 8)
    expect(value(gerrund, 'Focus')).toHaveTextContent('0 / of 8')
    expect(within(gerrund).getByRole('button', { name: '−1 Focus' })).toBeDisabled()
    expect(useGameStore.getState().game!.heroes[1]!.stats.focusSpent).toBe(8)
    expect(steps()).toBe(8)
  })

  it('at 0 Health the hero is Unconscious, and +1 Health brings them back', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const gerrund = hero('Gerrund the Blue')

    await tap(user, gerrund, '−1 Health', 5)
    expect(value(gerrund, 'Health')).toHaveTextContent('0 / of 5')
    expect(gerrund).toHaveAttribute('data-unconscious', 'true')
    expect(gerrund).toHaveAccessibleDescription('Unconscious. +1 Health brings this hero back.')
    expect(announcement()).toHaveTextContent(
      'Gerrund the Blue: Health 0 of 5. Gerrund the Blue is unconscious.',
    )
    expect(useGameStore.getState().game!.heroes[1]!.stats.knockouts).toBe(1)

    await tap(user, gerrund, '+1 Health')
    expect(gerrund).not.toHaveAttribute('data-unconscious')
    expect(within(gerrund).queryByText('Unconscious')).not.toBeInTheDocument()
    expect(announcement()).toHaveTextContent(
      'Gerrund the Blue: Health 1 of 5. Gerrund the Blue is back on their feet.',
    )
  })

  it('Rest adds +3 Health and +5 Focus, capped, as one undo step', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const lanon = hero('Sir Lanon by Ann')
    const rest = within(lanon).getByRole('button', { name: /^Rest/ })
    expect(rest).toBeDisabled()

    await tap(user, lanon, '−1 Health', 5)
    await tap(user, lanon, '−1 Focus', 1)
    expect(rest).toBeEnabled()
    const before = steps()

    await user.click(rest)
    expect(value(lanon, 'Health')).toHaveTextContent('6 / of 8')
    expect(value(lanon, 'Focus')).toHaveTextContent('5 / of 5')
    expect(steps()).toBe(before + 1)
    expect(announcement()).toHaveTextContent('Sir Lanon: Health 6 of 8. Sir Lanon: Focus 5 of 5.')

    act(() => undo())
    expect(value(lanon, 'Health')).toHaveTextContent('3 / of 8')
    expect(value(lanon, 'Focus')).toHaveTextContent('4 / of 5')
    expect(announcement()).toHaveTextContent('Sir Lanon: Health 3 of 8. Sir Lanon: Focus 4 of 5.')
  })

  it('announces nothing when a game starts and keeps the counters out of the live region', () => {
    render(<App />)
    startGame()
    expect(announcement()).toHaveTextContent('')
    for (const output of document.querySelectorAll('fieldset output')) {
      expect(output).toHaveAttribute('aria-live', 'off')
    }
  })

  it('shows all four heroes of a 4-hero game', () => {
    render(<App />)
    startGame({
      seats: [{ heroId: 'ethairna' }, { heroId: 'grok' }, { heroId: 'wyn' }, { heroId: 'gerrund' }],
    })
    const area = screen.getByRole('region', { name: 'Heroes' })
    expect(within(area).getAllByRole('region')).toHaveLength(4)
    expect(hero('Gerrund the Blue')).toBeInTheDocument()
  })
})
