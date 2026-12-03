import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { addMinion } from '@/game'
import { useGameStore } from '@/store/game'
import { useSettingsStore } from '@/store/settings'
import { useUiStore } from '@/store/ui'

const TWO = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }
const THREE = { seats: [...TWO.seats, { heroId: 'ethairna' }] }

function start(setup = TWO) {
  act(() => {
    useGameStore.getState().startGame(setup)
    useUiStore.getState().setView('game')
  })
}

const game = () => useGameStore.getState().game!
const steps = () => useGameStore.temporal.getState().pastStates.length
const torchPanel = () => screen.getByRole('region', { name: 'Torch' })
const vibrate = vi.fn<(pattern: VibratePattern) => boolean>()

beforeEach(() => {
  vibrate.mockReset()
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })
})

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  useSettingsStore.setState({ sound: false, vibration: true })
  localStorage.clear()
})

describe('torch track', () => {
  it('shows 21 spaces with the torch on the start space and the steps left', () => {
    render(<App />)
    start(THREE)
    const track = within(torchPanel()).getByRole('list', { name: 'Torch track, Act 1' })
    const spaces = within(track).getAllByRole('listitem')
    expect(spaces).toHaveLength(21)
    expect(spaces[4]).toHaveAttribute('aria-current', 'step')
    expect(spaces[4]).toHaveTextContent(
      'Space 5: Goblin Encounter, start for 3 heroes, the torch is here',
    )
    expect(spaces[0]).toHaveTextContent('start for 4 heroes, not used with 3 heroes')
    expect(spaces[20]).toHaveTextContent('Space 21: Skull')
    expect(torchPanel()).toHaveTextContent('16 steps to the skull')
  })

  it('End turn moves the torch down one space, counts a turn and is one undo step', async () => {
    const user = userEvent.setup()
    render(<App />)
    start({ seats: [...THREE.seats, { heroId: 'uliessa' }] })

    await user.click(screen.getByRole('button', { name: 'End turn' }))
    expect(game().torch).toBe(1)
    expect(game().stats.turns).toBe(1)
    expect(steps()).toBe(1)
    expect(torchPanel()).toHaveTextContent('19 steps to the skull')
    expect(screen.getByText('Torch: 19 steps to the skull.')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Explore' }))
    await user.click(screen.getByRole('button', { name: 'Torch die' }))
    expect(game().torch).toBe(3)
    expect(game().stats.turns).toBe(1)
  })

  it('manual fix moves without events and stops at the start space', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    const up = screen.getByRole('button', { name: '+1 torch, up' })
    expect(up).toBeDisabled()

    await user.click(screen.getByRole('button', { name: '−1 torch, down without events' }))
    expect(game().torch).toBe(8)
    expect(game().alerts).toEqual([])
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await user.click(up)
    expect(game().torch).toBe(7)
  })
})

describe('event alerts', () => {
  it('Enemy Action lists the activation order and must be dismissed; dismissing is no undo step', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(TWO)
    act(() =>
      useGameStore
        .getState()
        .apply((g) =>
          addMinion({ ...g, goblins: [{ spot: 1, goblinId: 'pokey' }] }, { minionId: 'ogre' }),
        ),
    )
    const before = steps()

    await user.click(screen.getByRole('button', { name: 'End turn' }))
    const alert = screen.getByRole('alertdialog', { name: 'Enemy Action' })
    expect(alert).toHaveTextContent('Torch space 9')
    const order = within(alert)
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    expect(order[0]).toBe('Hero abilities with the Enemy Action icon')
    expect(order[1]).toContain('Goblins, 1 to 4')
    expect(order[1]).toContain('1. Pokey')
    expect(order[order.length - 1]).toContain('Ogre')
    expect(vibrate).toHaveBeenCalledTimes(1)
    expect(screen.getByText('New event: Enemy Action')).toBeInTheDocument()

    await user.click(within(alert).getByRole('button', { name: 'Got it' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(game().alerts).toEqual([])
    expect(steps()).toBe(before + 1)
  })

  it('Act 2 torch die queues the boss ability, then the event; Undo on the card takes it all back', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(TWO)
    const boss = { id: 'dragon', markers: [8, 8], coveredAltars: [], lastDamaged: null }
    act(() => useGameStore.getState().apply((g) => ({ ...g, act: 2, torch: 1, boss })))
    expect(screen.getByRole('list', { name: 'Torch track, Act 2' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Torch die' }))
    const first = screen.getByRole('alertdialog', { name: 'Torch die' })
    expect(first).toHaveTextContent('Event 1 of 2')
    expect(first).toHaveTextContent('Dragon – Scorch')
    expect(vibrate).toHaveBeenCalledTimes(1)
    expect(screen.getByText('New event: Torch die, Enemy Action')).toBeInTheDocument()

    await user.click(within(first).getByRole('button', { name: 'Got it' }))
    const second = screen.getByRole('alertdialog', { name: 'Enemy Action' })
    expect(second).toHaveTextContent('Boss: Dragon')
    expect(second).toHaveTextContent('Inferno')

    vibrate.mockReset()
    await user.click(within(second).getByRole('button', { name: 'Undo' }))
    expect(game()).toMatchObject({ torch: 1, alerts: [] })
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('an alert that was open before a reload comes back, without buzzing again', () => {
    start(TWO)
    act(() => {
      useGameStore.setState((s) => ({
        game: {
          ...s.game!,
          alerts: [
            { id: 0, kind: 'enemy', space: 7 },
            { id: 1, kind: 'goblin', space: 8 },
          ],
          seq: 2,
        },
      }))
    })
    render(<App />)
    expect(screen.getByRole('alertdialog', { name: 'Enemy Action' })).toHaveTextContent(
      'Event 1 of 2 · Torch space 8',
    )
    expect(vibrate).not.toHaveBeenCalled()
  })

  it('a Goblin Encounter adds the drawn goblin on the lowest free spot and closes, as one step', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(TWO)
    const boomy = { spot: 1 as const, goblinId: 'boomy' }
    act(() => useGameStore.getState().apply((g) => ({ ...g, torch: 8, goblins: [boomy] })))
    const before = steps()

    await user.click(screen.getByRole('button', { name: 'End turn' }))
    const alert = screen.getByRole('alertdialog', { name: 'Goblin Encounter' })
    expect(alert).toHaveTextContent('Which goblin did you draw from the stack?')
    // Every type can be picked, even one already in play.
    await user.click(within(alert).getByRole('button', { name: 'Boomy' }))
    expect(game().goblins).toEqual([boomy, { spot: 2, goblinId: 'boomy' }])
    expect(game().alerts).toEqual([])
    expect(steps()).toBe(before + 2)
  })

  it('reaching the skull is a defeat; the buttons stop and Undo brings the game back', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(TWO)
    act(() => useGameStore.getState().apply((g) => ({ ...g, torch: 19 })))

    await user.click(screen.getByRole('button', { name: 'End turn' }))
    const alert = screen.getByRole('alertdialog', { name: 'Defeat' })
    expect(alert).toHaveTextContent('The torch reached the skull.')
    expect(game()).toMatchObject({ status: 'defeat', defeatCause: 'torch', torch: 20 })
    await user.click(within(alert).getByRole('button', { name: 'Stay on the board' }))

    expect(screen.getByRole('button', { name: 'End turn' })).toBeDisabled()
    expect(screen.getByText('The game is over.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(game()).toMatchObject({ status: 'playing', torch: 19 })
    expect(screen.getByRole('button', { name: 'End turn' })).toBeEnabled()
  })

  it('does not vibrate when vibration is off', async () => {
    const user = userEvent.setup()
    useSettingsStore.setState({ vibration: false })
    render(<App />)
    start(TWO)
    await user.click(screen.getByRole('button', { name: 'End turn' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(vibrate).not.toHaveBeenCalled()
  })
})
