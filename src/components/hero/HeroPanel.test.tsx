import { act, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'

import App from '@/App'
import type { GameSetup } from '@/game'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

const SETUP: GameSetup = {
  seats: [
    { heroId: 'sir-lanon', playerName: 'Ann' },
    { custom: { name: 'Brenna', maxHealth: 3, maxFocus: 2, speed: 2 } },
  ],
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
  it('shows art, name, class, player, stats and a collapsed ability for a base hero', () => {
    render(<App />)
    startGame()
    const lanon = hero('Sir Lanon')

    expect(within(lanon).getByText('Human Paladin')).toBeInTheDocument()
    expect(within(lanon).getByText('Played by Ann')).toBeInTheDocument()
    expect(value(lanon, 'Health')).toHaveTextContent('8 / of 8')
    expect(value(lanon, 'Focus')).toHaveTextContent('5 / of 5')

    const stats = within(lanon).getByRole('list', { name: 'Stats' })
    expect(stats).toHaveTextContent('Speed3Defense5Strength dice3Agility dice1Intelligence dice2')

    const ability = within(lanon).getByText('Divine Might').closest('details')!
    expect(ability).not.toHaveAttribute('open')
    expect(ability).toHaveTextContent('Check: Intelligence dice, 4 or higher')
  })

  it('a custom hero shows only the stats that were entered and no ability', () => {
    render(<App />)
    startGame()
    const brenna = hero('Brenna')
    expect(within(brenna).getByText('Custom hero')).toBeInTheDocument()
    expect(within(brenna).getByRole('list', { name: 'Stats' })).toHaveTextContent(/^Speed2$/)
    expect(within(brenna).queryByText(/Ability/)).not.toBeInTheDocument()
  })

  it('±1 is clamped to 0..max: the buttons stop at the ends', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const brenna = hero('Brenna')

    expect(within(brenna).getByRole('button', { name: 'Increase Health' })).toBeDisabled()
    expect(within(brenna).getByRole('button', { name: 'Increase Focus' })).toBeDisabled()

    await tap(user, brenna, 'Decrease Focus', 2)
    expect(value(brenna, 'Focus')).toHaveTextContent('0 / of 2')
    expect(within(brenna).getByRole('button', { name: 'Decrease Focus' })).toBeDisabled()
    expect(useGameStore.getState().game!.heroes[1]!.stats.focusSpent).toBe(2)
    expect(steps()).toBe(2)
  })

  it('at 0 Health the hero is Unconscious, and +1 Health brings them back', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const brenna = hero('Brenna')

    await tap(user, brenna, 'Decrease Health', 3)
    expect(value(brenna, 'Health')).toHaveTextContent('0 / of 3')
    expect(brenna).toHaveAttribute('data-unconscious', 'true')
    expect(brenna).toHaveAccessibleDescription('Unconscious. +1 Health brings this hero back.')
    expect(announcement()).toHaveTextContent('Brenna: Health 0 of 3. Brenna is unconscious.')
    expect(useGameStore.getState().game!.heroes[1]!.stats.knockouts).toBe(1)

    await tap(user, brenna, 'Increase Health')
    expect(brenna).not.toHaveAttribute('data-unconscious')
    expect(within(brenna).queryByText('Unconscious')).not.toBeInTheDocument()
    expect(announcement()).toHaveTextContent('Brenna: Health 1 of 3. Brenna is back on their feet.')
  })

  it('Rest adds +3 Health and +5 Focus, capped, as one undo step', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const lanon = hero('Sir Lanon')
    const rest = within(lanon).getByRole('button', { name: /^Rest/ })
    expect(rest).toBeDisabled()

    await tap(user, lanon, 'Decrease Health', 5)
    await tap(user, lanon, 'Decrease Focus', 1)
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
      seats: [
        { heroId: 'ethairna' },
        { heroId: 'grok' },
        { heroId: 'wyn' },
        { custom: { name: 'Kael', maxHealth: 6, maxFocus: 6 } },
      ],
    })
    const area = screen.getByRole('region', { name: 'Heroes' })
    expect(within(area).getAllByRole('region')).toHaveLength(4)
    expect(hero('Kael')).toBeInTheDocument()
    // A custom hero with no optional stats has no stats list.
    expect(within(hero('Kael')).queryByRole('list', { name: 'Stats' })).not.toBeInTheDocument()
  })
})
