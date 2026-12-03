import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { MINION_KILL_TORCH } from '@/data'
import { addMinion, changeMinionHealth, moveTorch } from '@/game'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

const TWO = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }
const RAT = { name: 'Rat', health: 1, defense: 2, speed: 3 }

function start(torch = 16) {
  act(() => {
    useGameStore.getState().startGame(TWO)
    useGameStore.getState().applyQuietly((g) => ({ ...g, torch }))
    useUiStore.getState().setView('game')
  })
}

const game = () => useGameStore.getState().game!
const steps = () => useGameStore.temporal.getState().pastStates.length
const minions = () => screen.getByRole('region', { name: 'Minions' })
const lair = () => screen.getByRole('region', { name: 'Lair' })
const card = (name: string) => within(minions()).getByRole('region', { name })

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('minions', () => {
  it('"Minion appears" lists the 8 types and adds the picked one with its stats', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    expect(within(minions()).queryAllByRole('region')).toHaveLength(0)

    await user.click(screen.getByRole('button', { name: 'Minion appears' }))
    const dialog = screen.getByRole('dialog', { name: 'Which minion appears?' })
    const tiles = within(dialog).getAllByRole('button', { name: /Move \d/ })
    expect(tiles).toHaveLength(8)
    await user.click(within(dialog).getByRole('button', { name: /^Ogre/ }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(steps()).toBe(1)
    const ogre = card('Ogre')
    expect(ogre).toHaveTextContent('Defense5')
    expect(ogre).toHaveTextContent('Speed4')
    expect(ogre).toHaveTextContent('1. from the left')
    expect(within(ogre).getByRole('group', { name: 'Health' })).toHaveTextContent('6 / of 6')
    expect(screen.getByText('Ogre appears.')).toBeInTheDocument()

    // The enemy action is behind the spell button.
    await user.click(within(ogre).getByRole('button', { name: 'Enemy action of Ogre' }))
    const action = screen.getByRole('dialog', { name: 'Ogre' })
    expect(action).toHaveTextContent('Enemy action: Move 4; heroes in its room −2 Health.')
    await user.click(within(action).getByRole('button', { name: 'Close' }))

    // A type already in play is marked, but can still be picked.
    await user.click(screen.getByRole('button', { name: 'Minion appears' }))
    expect(screen.getByRole('button', { name: /^Ogres*In play/ })).toBeEnabled()
  })

  it('adds a custom minion, which needs a name', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    await user.click(screen.getByRole('button', { name: 'Minion appears' }))
    await user.click(screen.getByRole('button', { name: 'Not in the list? Custom minion' }))

    const dialog = screen.getByRole('dialog', { name: 'Custom minion' })
    const submit = within(dialog).getByRole('button', { name: 'Minion appears' })
    expect(submit).toBeDisabled()
    await user.type(within(dialog).getByRole('textbox', { name: 'Name' }), '  Giant Rat ')
    await user.click(within(dialog).getByRole('button', { name: '−1 Health' }))
    await user.click(within(dialog).getByRole('button', { name: '+1 Speed' }))
    await user.click(submit)

    expect(game().minions[0]).toMatchObject({
      minionId: null,
      custom: { name: 'Giant Rat', health: 5, defense: 4, speed: 4 },
      health: 5,
    })
    const rat = card('Giant Rat')
    expect(rat).toHaveTextContent('Custom minion')
    await user.click(within(rat).getByRole('button', { name: 'Enemy action of Giant Rat' }))
    expect(screen.getByRole('dialog', { name: 'Giant Rat' })).toHaveTextContent(
      'Use the enemy action on its card.',
    )
  })

  it('a kill moves the torch +6, fills a Lair slot and counts, all in one undo step', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(16)
    act(() => useGameStore.getState().apply((g) => addMinion(g, { custom: { ...RAT, health: 2 } })))
    const rat = card('Rat')
    await user.click(within(rat).getByRole('button', { name: '−1 Health' }))
    expect(screen.getByText('Rat: Health 1 of 2.')).toBeInTheDocument()
    const before = steps()

    await user.click(within(rat).getByRole('button', { name: '−1 Health' }))
    expect(steps()).toBe(before + 1)
    expect(game()).toMatchObject({ torch: 16 - MINION_KILL_TORCH, lairFilled: 1 })
    expect(game().stats.minionsKilled).toBe(1)
    expect(rat).toHaveAccessibleDescription(
      'Defeated. Its kill moved the torch and filled a Lair heart slot.',
    )
    expect(within(rat).queryByRole('button', { name: '−1 Health' })).not.toBeInTheDocument()
    expect(screen.getByText('Rat defeated. Torch +6. Lair 1 of 2.')).toBeInTheDocument()
    expect(lair()).toHaveTextContent('1 of 2 heart slots filled')

    act(() => undo())
    expect(game()).toMatchObject({ torch: 16, lairFilled: 0 })
    expect(game().stats.minionsKilled).toBe(0)
    expect(within(card('Rat')).getByRole('group', { name: 'Health' })).toHaveTextContent('1 / of 2')
    expect(lair()).toHaveTextContent('0 of 2 heart slots filled')
  })

  it('a kill next to the start space only moves the torch to it', async () => {
    const user = userEvent.setup()
    render(<App />)
    start(9)
    act(() => useGameStore.getState().apply((g) => addMinion(g, { custom: RAT })))
    await user.click(within(card('Rat')).getByRole('button', { name: '−1 Health' }))
    expect(game().torch).toBe(7)
    expect(screen.getByText('Rat defeated. Torch +2. Lair 1 of 2.')).toBeInTheDocument()
  })

  it('a defeated card can be removed; the kill stays', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    act(() => {
      const { apply } = useGameStore.getState()
      apply((g) => addMinion(g, { custom: RAT }))
      apply((g) => addMinion(g, { minionId: 'troll' }))
      apply((g) => changeMinionHealth(g, 0, -1))
    })
    expect(card('Troll')).toHaveTextContent('1. from the left')
    await user.click(screen.getByRole('button', { name: 'Remove card: Rat' }))
    expect(game().minions.map((x) => x.minionId)).toEqual(['troll'])
    expect(game().stats.minionsKilled).toBe(1)
    expect(screen.getByText('Rat removed from the table.')).toBeInTheDocument()

    act(() => undo())
    expect(screen.getByText('Rat is back on the table, defeated.')).toBeInTheDocument()
    expect(screen.queryByText('Rat appears.')).not.toBeInTheDocument()
  })

  it('the Enemy Action alert lists minions in play left to right', () => {
    render(<App />)
    start()
    act(() => {
      const { apply } = useGameStore.getState()
      for (const id of ['troll', 'ooze', 'ogre']) apply((g) => addMinion(g, { minionId: id }))
      apply((g) => ({ ...g, minions: g.minions.map((x) => ({ ...x, health: 1 })) }))
      apply((g) => changeMinionHealth(g, 1, -1))
      apply((g) => ({ ...g, torch: 9 }))
      apply((g) => moveTorch(g, 'endTurn', { now: 1 }))
    })
    const alert = screen.getByRole('alertdialog', { name: 'Enemy Action' })
    const items = within(alert).getAllByText(/^(Troll|Ooze|Ogre)$/)
    expect(items.map((x) => x.textContent)).toEqual(['Troll', 'Ogre'])
  })
})

describe('Lair heart slots', () => {
  it('Enter the Lair is enabled once every slot is filled', () => {
    render(<App />)
    start()
    const enter = within(lair()).getByRole('button', { name: 'Enter the Lair' })
    expect(enter).toBeDisabled()
    act(() => {
      const { apply } = useGameStore.getState()
      for (let uid = 0; uid < 2; uid++) {
        apply((g) => addMinion(g, { custom: RAT }))
        apply((g) => changeMinionHealth(g, uid, -1))
      }
    })
    // Ready: the Lair moves above the torch strip, with Enter the Lair enabled.
    expect(lair()).toHaveTextContent('2 of 2 heart slots filled')
    expect(within(lair()).getByRole('button', { name: 'Enter the Lair' })).toBeEnabled()
    const torch = screen.getByRole('region', { name: 'Torch' })
    expect(lair().compareDocumentPosition(torch) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
