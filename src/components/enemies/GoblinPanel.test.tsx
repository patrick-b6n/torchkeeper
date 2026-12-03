import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { moveTorch, type Game } from '@/game'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

const TWO = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }

const SPOTS = [1, 2, 3, 4] as const

/** Goblins of the given types on spots 1, 2, … */
const onSpots = (...ids: string[]): Game['goblins'] =>
  ids.map((goblinId, i) => ({ spot: SPOTS[i]!, goblinId }))

function start(goblins: Game['goblins'] = []) {
  act(() => {
    useGameStore.getState().startGame(TWO)
    useGameStore.getState().applyQuietly((g) => ({ ...g, goblins }))
    useUiStore.getState().setView('game')
  })
}

const game = () => useGameStore.getState().game!
const spots = () => game().goblins.map((g) => [g.spot, g.goblinId])
const steps = () => useGameStore.temporal.getState().pastStates.length
const panel = () => screen.getByRole('region', { name: 'Goblins' })

async function pick(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(within(panel()).getByRole('button', { name: /Goblin appears/ }))
  const dialog = screen.getByRole('dialog', { name: 'Which goblin did you draw?' })
  await user.click(within(dialog).getByRole('button', { name }))
}

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('goblins', () => {
  it('"Goblin appears" adds the drawn type on the lowest free spot, duplicates included', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    expect(panel()).toHaveTextContent('0 goblins in play')
    expect(within(panel()).queryAllByRole('region')).toHaveLength(0)

    await pick(user, 'Pokey')
    await pick(user, 'Pokey')
    expect(spots()).toEqual([
      [1, 'pokey'],
      [2, 'pokey'],
    ])
    expect(steps()).toBe(2)
    expect(panel()).toHaveTextContent('2 goblins in play')
    const cards = within(panel()).getAllByRole('region', { name: 'Pokey' })
    expect(cards.map((c) => within(c).getByText(/^Goblin \d$/).textContent)).toEqual([
      'Goblin 1',
      'Goblin 2',
    ])
    expect(screen.getByText('Goblin 2, Pokey, joins. Goblins in play: 2.')).toBeInTheDocument()
  })

  it('the spell button shows the behaviour; Kill frees the spot, which fills first', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(onSpots('boomy', 'pokey', 'shooty'))

    await user.click(screen.getByRole('button', { name: 'Behaviour of goblin 2, Pokey' }))
    const dialog = screen.getByRole('dialog', { name: '2. Pokey' })
    expect(dialog).toHaveTextContent(
      'Behaviour: Within 1 of a hero: damage equal to the number of goblins.',
    )
    await user.click(within(dialog).getByRole('button', { name: 'Close' }))

    await user.click(within(panel()).getByRole('button', { name: 'Kill goblin 2, Pokey' }))
    expect(spots()).toEqual([
      [1, 'boomy'],
      [3, 'shooty'],
    ])
    expect(game().stats.goblinsKilled).toBe(1)
    expect(panel()).toHaveTextContent('Goblins killed: 1')
    expect(
      screen.getByText('Goblin 2, Pokey, back in the pool. Goblins in play: 2.'),
    ).toBeInTheDocument()

    await pick(user, 'Stabby')
    expect(spots()).toEqual([
      [1, 'boomy'],
      [2, 'stabby'],
      [3, 'shooty'],
    ])

    // Undo twice: the kill comes back undone too.
    act(() => undo())
    act(() => undo())
    expect(spots()).toEqual([
      [1, 'boomy'],
      [2, 'pokey'],
      [3, 'shooty'],
    ])
    expect(game().stats.goblinsKilled).toBe(0)
  })

  it('with all 4 in play, adding another is a defeat that Undo takes back', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(onSpots('boomy', 'pokey', 'shooty', 'stabby'))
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
    expect(game().status).toBe('playing')
    expect(game().goblins).toHaveLength(4)
    expect(within(panel()).getByRole('button', { name: 'Add a 5th goblin: defeat' })).toBeEnabled()
  })

  it('the Enemy Action alert lists the goblins in play by spot with their behaviour', () => {
    render(<App />)
    start(onSpots('pokey', 'stabby'))
    act(() => {
      useGameStore.getState().applyQuietly((g) => ({ ...g, torch: 4 }))
      useGameStore.getState().apply((g) => moveTorch(g, 'endTurn', { now: 1 }))
    })
    const alert = screen.getByRole('alertdialog', { name: 'Enemy Action' })
    expect(alert).toHaveTextContent('Goblins in play: 2.')
    expect(alert).toHaveTextContent('1. Pokey: Within 1 of a hero')
    expect(alert).toHaveTextContent('2. Stabby: Sharing a room with a hero')
  })
})
