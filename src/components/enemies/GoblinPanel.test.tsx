import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { moveTorch } from '@/game'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

const TWO = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }

function start(goblins: (1 | 2 | 3 | 4)[] = []) {
  act(() => {
    useGameStore.getState().startGame(TWO)
    useGameStore.getState().applyQuietly((g) => ({ ...g, goblins }))
    useUiStore.getState().setView('game')
  })
}

const game = () => useGameStore.getState().game!
const steps = () => useGameStore.temporal.getState().pastStates.length
const panel = () => screen.getByRole('region', { name: 'Goblins' })
const slot = (name: RegExp) => within(panel()).getByRole('button', { name })

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('goblins', () => {
  it('shows 4 numbered slots and adds the lowest free number, one undo step each', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    expect(panel()).toHaveTextContent('0goblins in play')
    expect(slot(/^1\. Boomy, ?In the pool$/)).toHaveAttribute('aria-expanded', 'false')
    expect(slot(/^4\. Stabby, ?In the pool$/)).toBeInTheDocument()

    await user.click(within(panel()).getByRole('button', { name: 'Add goblin 1' }))
    await user.click(within(panel()).getByRole('button', { name: 'Add goblin 2' }))
    expect(game().goblins).toEqual([1, 2])
    expect(steps()).toBe(2)
    expect(panel()).toHaveTextContent('2goblins in play')
    expect(slot(/^2\. Pokey, ?In play$/)).toBeInTheDocument()
    expect(screen.getByText('Goblin 2, Pokey, joins. Goblins in play: 2.')).toBeInTheDocument()
  })

  it('tapping a goblin shows its behaviour and Kill, which frees its number', async () => {
    const user = userEvent.setup()
    render(<App />)
    start([1, 2, 3])
    expect(within(panel()).queryByRole('button', { name: /^Kill/ })).not.toBeInTheDocument()

    await user.click(slot(/^2\. Pokey/))
    expect(slot(/^2\. Pokey/)).toHaveAttribute('aria-expanded', 'true')
    expect(panel()).toHaveTextContent(
      'Behaviour: Within 1 of a hero: damage equal to the number of goblins.',
    )
    await user.click(within(panel()).getByRole('button', { name: 'Kill goblin 2, Pokey' }))
    expect(game().goblins).toEqual([1, 3])
    expect(game().stats.goblinsKilled).toBe(1)
    expect(panel()).toHaveTextContent('Goblins killed: 1')
    expect(
      screen.getByText('Goblin 2, Pokey, back in the pool. Goblins in play: 2.'),
    ).toBeInTheDocument()

    // The freed number comes back first.
    await user.click(within(panel()).getByRole('button', { name: 'Add goblin 2' }))
    expect(game().goblins).toEqual([1, 2, 3])

    // Undo twice: the kill comes back undone too.
    act(() => undo())
    act(() => undo())
    expect(game().goblins).toEqual([1, 2, 3])
    expect(game().stats.goblinsKilled).toBe(0)
  })

  it('a pool goblin can be expanded for its behaviour but has no Kill', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    await user.click(slot(/^3\. Shooty/))
    expect(panel()).toHaveTextContent('Behaviour: Move 2, then 1 damage to heroes within 2.')
    expect(within(panel()).queryByRole('button', { name: /^Kill/ })).not.toBeInTheDocument()
  })

  it('with all 4 in play, adding another is a defeat that Undo takes back', async () => {
    const user = userEvent.setup()
    render(<App />)
    start([1, 2, 3, 4])
    const add = within(panel()).getByRole('button', { name: 'Add a 5th goblin: defeat' })
    expect(add).toHaveAccessibleDescription(
      'All 4 goblins are in play. If another one has to join, the game is lost.',
    )

    await user.click(add)
    expect(game()).toMatchObject({ status: 'defeat', defeatCause: 'goblins' })
    const alert = screen.getByRole('alertdialog', { name: 'Defeat' })
    expect(alert).toHaveTextContent('all 4 are already in play')
    await user.click(within(alert).getByRole('button', { name: 'Stay on the board' }))
    expect(within(panel()).getByRole('button', { name: 'Add a 5th goblin: defeat' })).toBeDisabled()

    act(() => undo())
    expect(game()).toMatchObject({ status: 'playing', goblins: [1, 2, 3, 4] })
    expect(within(panel()).getByRole('button', { name: 'Add a 5th goblin: defeat' })).toBeEnabled()
  })

  it('the Enemy Action alert lists the goblins in play with their behaviour and count', () => {
    render(<App />)
    start([2, 4])
    act(() => {
      useGameStore.getState().applyQuietly((g) => ({ ...g, torch: 4 }))
      useGameStore.getState().apply((g) => moveTorch(g, 'endTurn', { now: 1 }))
    })
    const alert = screen.getByRole('alertdialog', { name: 'Enemy Action' })
    expect(alert).toHaveTextContent('Goblins in play: 2.')
    expect(alert).toHaveTextContent('2. Pokey: Within 1 of a hero')
    expect(alert).toHaveTextContent('4. Stabby: Sharing a room with a hero')
  })
})
