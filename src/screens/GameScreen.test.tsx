import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { changeHeroHealth } from '@/game'
import { useGameStore } from '@/store/game'
import { initialView, useUiStore } from '@/store/ui'

const SETUP = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }

function startGame() {
  act(() => {
    useGameStore.getState().startGame(SETUP)
    useUiStore.getState().setView('game')
  })
}

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('game screen', () => {
  it('shows Undo, disabled until something can be undone', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()

    const undo = screen.getByRole('button', { name: 'Undo' })
    expect(undo).toBeDisabled()
    expect(undo).toHaveAccessibleDescription('0 steps to undo')

    act(() => useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1)))
    expect(undo).toBeEnabled()
    expect(undo).toHaveAccessibleDescription('1 steps to undo')

    await user.click(undo)
    expect(useGameStore.getState().game?.heroes[0]?.health).toBe(8)
    expect(undo).toBeDisabled()
  })

  it('the Undo button is at least 56px tall', () => {
    render(<App />)
    startGame()
    expect(screen.getByRole('button', { name: 'Undo' })).toHaveClass('min-h-tap')
  })

  it('New game asks first; Cancel keeps the game', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    act(() => useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1)))

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'New game' }))
    expect(screen.getByRole('alertdialog', { name: 'Start a new game?' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(useGameStore.getState().game).not.toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toHaveLength(1)
  })

  it('confirming New game clears the game and its history and opens setup', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    act(() => useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1)))

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'New game' }))
    await user.click(screen.getByRole('button', { name: 'Delete and start over' }))

    expect(useGameStore.getState().game).toBeNull()
    expect(useGameStore.temporal.getState().pastStates).toEqual([])
    expect(screen.getByRole('heading', { level: 2, name: 'Setup' })).toBeInTheDocument()
  })

  it('says so when no game is running', () => {
    render(<App />)
    act(() => useUiStore.getState().setView('game'))
    expect(screen.getByText('No game is running.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })
})

describe('initialView', () => {
  it('reopens a running game, the result of a finished one, or setup', () => {
    useGameStore.getState().startGame(SETUP)
    const game = useGameStore.getState().game!
    expect(initialView(null)).toBe('setup')
    expect(initialView(game)).toBe('game')
    expect(initialView({ ...game, status: 'defeat', defeatCause: 'torch' })).toBe('end')
    expect(initialView({ ...game, status: 'victory' })).toBe('end')
  })
})
