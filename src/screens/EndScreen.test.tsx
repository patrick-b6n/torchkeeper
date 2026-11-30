import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { changeHeroHealth, moveTorch } from '@/game'
import { useGameStore } from '@/store/game'
import { useHistoryStore } from '@/store/history'
import { useUiStore } from '@/store/ui'

const SETUP = { seats: [{ heroId: 'sir-lanon', playerName: 'Ann' }, { heroId: 'wyn' }] }

function startGame() {
  act(() => {
    useGameStore.getState().startGame(SETUP)
    useUiStore.getState().setView('game')
  })
}

/** Moves the torch to the skull, dismissing every event on the way (quietly, like the cards). */
function runTorchToSkull() {
  act(() => {
    const store = useGameStore.getState()
    while (useGameStore.getState().game?.status === 'playing') {
      store.apply((g) => moveTorch(g, 'endTurn', { now: Date.now() }))
      const alerts = useGameStore.getState().game?.alerts ?? []
      const ending = alerts.filter((a) => a.kind === 'defeat')
      store.applyQuietly((g) => ({ ...g, alerts: ending }))
    }
  })
}

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useHistoryStore.getState().clear()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('end screen', () => {
  it('goes from the Defeat alert to the result, and Undo returns to play without a duplicate', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    act(() => {
      for (let i = 0; i < 3; i++) useGameStore.getState().apply((g) => changeHeroHealth(g, 0, -1))
    })
    runTorchToSkull()

    const alert = screen.getByRole('alertdialog', { name: 'Defeat' })
    await user.click(within(alert).getByRole('button', { name: 'See the result' }))

    expect(useUiStore.getState().view).toBe('end')
    const heading = screen.getByRole('heading', { level: 2, name: 'Defeat' })
    expect(within(heading).getByText('Defeat')).toHaveFocus()
    expect(screen.getByText(/The torch reached the skull/)).toBeInTheDocument()
    expect(screen.getByText('Reached the skull')).toBeInTheDocument()
    expect(screen.getByText('Lair not reached')).toBeInTheDocument()
    const row = screen.getByRole('row', { name: /Sir Lanon/ })
    expect(
      within(row)
        .getAllByRole('cell')
        .map((c) => c.textContent),
    ).toEqual(['3', '0', '0'])
    expect(within(row).getByText('Player: Ann')).toBeInTheDocument()
    expect(useHistoryStore.getState().games).toHaveLength(1)

    await user.click(screen.getByRole('button', { name: 'Undo' }))
    expect(useGameStore.getState().game?.status).toBe('playing')
    expect(useUiStore.getState().view).toBe('game')
    expect(useHistoryStore.getState().games).toEqual([])

    runTorchToSkull()
    expect(useHistoryStore.getState().games).toHaveLength(1)
  })

  it('Dungeon exhausted asks first, then ends the game on the end screen', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Dungeon exhausted' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(useGameStore.getState().game?.status).toBe('playing')

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitem', { name: 'Dungeon exhausted' }))
    await user.click(screen.getByRole('button', { name: 'End in defeat' }))
    expect(useGameStore.getState().game).toMatchObject({
      status: 'defeat',
      defeatCause: 'exhausted',
    })
    expect(screen.getByRole('heading', { level: 2, name: 'Defeat' })).toBeInTheDocument()
    expect(screen.getByText(/no Lair Door was found/)).toBeInTheDocument()

    // New game keeps the history.
    await user.click(screen.getByRole('button', { name: 'New game' }))
    expect(useGameStore.getState().game).toBeNull()
    expect(useUiStore.getState().view).toBe('setup')
    expect(useHistoryStore.getState().games).toHaveLength(1)
  })

  it('the game screen offers the result after the alert was closed', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    runTorchToSkull()
    await user.click(screen.getByRole('button', { name: 'Stay on the board' }))
    expect(screen.getByText('The game is over.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'See the result' }))
    expect(useUiStore.getState().view).toBe('end')
  })

  it('says so when there is no finished game', () => {
    render(<App />)
    startGame()
    act(() => useUiStore.getState().setView('end'))
    expect(screen.getByText('The game is still running.')).toBeInTheDocument()
  })
})

describe('history screen', () => {
  it('lists finished games with totals, and clears them after a confirmation', async () => {
    const user = userEvent.setup()
    render(<App />)
    for (let i = 0; i < 2; i++) {
      startGame()
      runTorchToSkull()
    }
    act(() => useUiStore.getState().setView('history'))

    expect(screen.getByRole('heading', { level: 2, name: 'History' })).toBeInTheDocument()
    expect(screen.getByText('Games played').nextSibling).toHaveTextContent('2')
    expect(screen.getByText('Win rate').nextSibling).toHaveTextContent('0% (0 of 2)')
    expect(screen.getByText('Most played hero').nextSibling).toHaveTextContent(
      'Sir Lanon, Wyn Keleas (2 games)',
    )
    expect(screen.getByText('Lost before the Lair: 2 games')).toBeInTheDocument()
    expect(
      screen.getAllByText(/Defeat · The torch reached the skull/, { selector: 'span' }),
    ).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Clear history' }))
    await user.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(useHistoryStore.getState().games).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Clear history' }))
    await user.click(screen.getByRole('button', { name: 'Delete history' }))
    expect(useHistoryStore.getState().games).toEqual([])
    expect(screen.getByText(/No finished games yet/)).toBeInTheDocument()
  })
})
