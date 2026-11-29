import { act, render, screen, within } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'

import App from '@/App'
import { activeTorchLayout, coveredMatEntries, startSpace } from '@/game'
import { useGameStore } from '@/store/game'
import { SETUP_STORAGE_KEY, useSetupStore } from '@/store/setup'
import { useUiStore } from '@/store/ui'

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useSetupStore.getState().reset()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

function seat(n: number) {
  return screen.getByRole('region', { name: `Seat ${n}` })
}

function escape(text: string) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

async function pickHero(user: UserEvent, n: number, hero: string) {
  await user.click(within(seat(n)).getByRole('button', { name: /hero$/i }))
  const dialog = await screen.findByRole('dialog', { name: `Hero for seat ${n}` })
  await user.click(within(dialog).getByRole('button', { name: new RegExp(`^${escape(hero)}`) }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
}

describe('setup screen', () => {
  it('sets up a 2-hero game and starts it', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(screen.getByRole('button', { name: '2 heroes' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getAllByRole('region', { name: /^Seat \d$/ })).toHaveLength(2)

    const start = screen.getByRole('button', { name: 'Start game' })
    expect(start).toBeDisabled()
    expect(start).toHaveAccessibleDescription('Choose a hero for seat 1, 2.')

    await pickHero(user, 1, 'Sir Lanon')
    expect(within(seat(1)).getByText('Human Paladin')).toBeInTheDocument()
    await user.type(within(seat(1)).getByLabelText(/Player name/), '  Ann ')
    expect(start).toHaveAccessibleDescription('Choose a hero for seat 2.')
    await pickHero(user, 2, 'Wyn')

    await user.click(start)

    const game = useGameStore.getState().game
    if (!game) throw new Error('no game')
    expect(game.status).toBe('playing')
    expect(game.act).toBe(1)
    expect(game.heroCount).toBe(2)
    expect(game.torch).toBe(startSpace(activeTorchLayout(1), 2))
    expect(game.heroes.map((h) => [h.heroId, h.playerName])).toEqual([
      ['sir-lanon', 'Ann'],
      ['wyn', ''],
    ])
    for (const hero of game.heroes) {
      expect(hero.health).toBe(hero.maxHealth)
      expect(hero.focus).toBe(hero.maxFocus)
      // Both Hand slots empty: they show the hero's two mat entries.
      expect(hero.equipment.hand).toEqual([null, null])
      expect(coveredMatEntries(hero)).toEqual([])
    }
    expect(game.lairFilled).toBe(0)
    expect(game.goblins).toEqual([])
    expect(game.minions).toEqual([])
    expect(game.boss).toBeNull()
    expect(game.alerts).toEqual([])

    expect(screen.getByRole('button', { name: 'Game' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
    // The draft is cleared once the game is running.
    expect(useSetupStore.getState().seats[0]?.choice).toBeNull()
  })

  it('sets up a 4-hero game with a custom hero and starts it', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '4 heroes' }))
    expect(screen.getAllByRole('region', { name: /^Seat \d$/ })).toHaveLength(4)

    await pickHero(user, 1, 'Ethairna')
    await pickHero(user, 2, "Grok U'll")
    await pickHero(user, 3, 'Gerrund the Blue')

    // Seat 4: a custom hero.
    await user.click(within(seat(4)).getByRole('button', { name: 'Choose hero' }))
    let dialog = await screen.findByRole('dialog', { name: 'Hero for seat 4' })
    // A hero another seat has can't be picked twice, and says who has it.
    const ethairna = within(dialog).getByRole('button', { name: /^Ethairna/ })
    expect(ethairna).toBeDisabled()
    expect(ethairna).toHaveTextContent('Seat 1')
    await user.click(within(dialog).getByRole('button', { name: /^Custom hero/ }))
    dialog = screen.getByRole('dialog', { name: 'Custom hero for seat 4' })
    const use = within(dialog).getByRole('button', { name: 'Use this hero' })
    expect(use).toBeDisabled()
    await user.type(within(dialog).getByLabelText('Hero name'), 'Brenna')
    await user.click(within(dialog).getByRole('button', { name: 'Increase Max Health' }))
    await user.click(within(dialog).getByRole('button', { name: 'Decrease Max Focus' }))
    await user.click(within(dialog).getByRole('button', { name: 'Increase Speed' }))
    await user.click(use)
    expect(within(seat(4)).getByText('Brenna')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Start game' }))

    const game = useGameStore.getState().game
    if (!game) throw new Error('no game')
    expect(game.heroCount).toBe(4)
    expect(game.torch).toBe(startSpace(activeTorchLayout(1), 4))
    expect(game.heroes.map((h) => h.heroId)).toEqual(['ethairna', 'grok', 'gerrund', null])
    expect(game.heroes[3]).toMatchObject({
      custom: { name: 'Brenna', maxHealth: 7, maxFocus: 5, speed: 1 },
      health: 7,
      maxHealth: 7,
      focus: 5,
      maxFocus: 5,
    })
    expect(game.heroes.every((h) => h.health === h.maxHealth && h.focus === h.maxFocus)).toBe(true)
    expect(game.lairFilled).toBe(0)
    expect(screen.getByRole('button', { name: 'Game' })).toHaveAttribute('aria-current', 'page')
  })

  it('keeps hidden seats when the hero count shrinks and drops repeats when it grows', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: '3 heroes' }))
    await pickHero(user, 3, 'Wyn')
    await user.click(screen.getByRole('button', { name: '2 heroes' }))
    // Seat 3 is out of play, so Wyn is free for seat 1.
    await pickHero(user, 1, 'Wyn')
    await user.click(screen.getByRole('button', { name: '3 heroes' }))
    expect(within(seat(1)).getByText('Wyn Keleas')).toBeInTheDocument()
    expect(within(seat(3)).getByText('No hero chosen yet.')).toBeInTheDocument()
  })

  it('saves the draft so a reload keeps it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: '3 heroes' }))
    await pickHero(user, 2, 'Sir Lanon')

    const saved = JSON.parse(localStorage.getItem(SETUP_STORAGE_KEY) ?? 'null')
    expect(saved.state.heroCount).toBe(3)
    expect(saved.state.seats[1].choice).toEqual({ kind: 'hero', heroId: 'sir-lanon' })
  })

  it('offers Continue and New game when a game is saved', async () => {
    const user = userEvent.setup()
    act(() => useGameStore.getState().startGame({ seats: [{ heroId: 'wyn' }, { heroId: 'grok' }] }))
    render(<App />)

    expect(screen.getByRole('region', { name: 'Game in progress' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Start game' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByRole('button', { name: 'Game' })).toHaveAttribute('aria-current', 'page')

    await user.click(screen.getByRole('button', { name: 'Setup' }))
    await user.click(screen.getByRole('button', { name: 'New game' }))
    await user.click(screen.getByRole('button', { name: 'Delete and start over' }))
    expect(useGameStore.getState().game).toBeNull()
    expect(screen.getByRole('button', { name: 'Start game' })).toBeInTheDocument()
  })
})
