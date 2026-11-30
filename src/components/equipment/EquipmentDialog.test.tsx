import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

function startGame() {
  act(() => {
    useGameStore.getState().startGame({
      seats: [
        { heroId: 'sir-lanon' },
        { heroId: 'wyn' },
        { custom: { name: 'Brenna', maxHealth: 4, maxFocus: 3 } },
      ],
    })
    useUiStore.getState().setView('game')
  })
}

const steps = () => useGameStore.temporal.getState().pastStates.length
const hero = (seat: number) => useGameStore.getState().game!.heroes[seat]!
const panel = (name: string) => screen.getByRole('region', { name })
const dialog = () => screen.getByRole('dialog')

async function openEquipment(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(within(panel(name)).getByRole('button', { name: /^Equipment of/ }))
  return dialog()
}

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('equipment dialog', () => {
  it('shows the mat entries under the empty Hand slots and an empty slot of every type', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    expect(
      within(panel('Sir Lanon')).getByRole('button', {
        name: 'Equipment of Sir Lanon: 0 of 7 slots filled',
      }),
    ).toBeInTheDocument()

    const d = await openEquipment(user, 'Sir Lanon')
    expect(within(d).getByText('Sir Lanon: Equipment')).toBeInTheDocument()
    expect(within(d).getByText('Healing Hands')).toBeInTheDocument()
    expect(within(d).getByRole('button', { name: /Hand 1 · Empty/ })).toHaveTextContent('Hammer')
    for (const slot of [
      'Garb · Empty',
      'Trinket 1 · Empty',
      'Trinket 2 · Empty',
      'Spell 2 · Empty',
    ]) {
      expect(within(d).getByRole('button', { name: new RegExp(slot) })).toBeInTheDocument()
    }
    expect(within(d).queryByText('Covered')).not.toBeInTheDocument()
  })

  it('equips Hand loot over the chosen mat entry, greys it out, and discards it again', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const d = await openEquipment(user, 'Sir Lanon')

    await user.click(within(d).getByRole('button', { name: /Hand 2 · Empty/ }))
    expect(within(dialog()).getByText('Choose Hand loot')).toBeInTheDocument()
    expect(within(dialog()).getByText(/It will cover Healing Hands/)).toBeInTheDocument()
    // Only Hand loot is listed.
    expect(within(dialog()).queryByText('Elven Chain')).not.toBeInTheDocument()
    expect(within(dialog()).queryByText('Chain Lightning')).not.toBeInTheDocument()
    await user.click(within(dialog()).getByRole('button', { name: /^Crossbow/ }))

    expect(hero(0).equipment.hand).toEqual([null, { kind: 'card', id: 'crossbow' }])
    expect(steps()).toBe(1)
    expect(within(dialog()).getByText('Sir Lanon: Equipment')).toBeInTheDocument()
    expect(within(dialog()).getByText('Covered')).toBeInTheDocument()
    expect(within(dialog()).getByText('Healing Hands')).toHaveClass('line-through')
    expect(within(dialog()).getByText('Sir Lanon equipped Crossbow.')).toBeInTheDocument()

    await user.click(within(dialog()).getByRole('button', { name: 'Cover Hammer instead' }))
    expect(hero(0).equipment.hand).toEqual([{ kind: 'card', id: 'crossbow' }, null])
    expect(within(dialog()).getByText('Hammer')).toHaveClass('line-through')

    await user.click(within(dialog()).getByRole('button', { name: 'Discard' }))
    expect(hero(0).equipment.hand).toEqual([null, null])
    expect(within(dialog()).queryByText('Covered')).not.toBeInTheDocument()
    expect(steps()).toBe(3)
  })

  it('disables cards another hero holds and says who has them', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    let d = await openEquipment(user, 'Sir Lanon')
    await user.click(within(d).getByRole('button', { name: /Spell 1 · Empty/ }))
    await user.click(within(dialog()).getByRole('button', { name: /^Chain Lightning/ }))
    await user.click(within(dialog()).getByRole('button', { name: 'Close' }))

    d = await openEquipment(user, 'Wyn Keleas')
    await user.click(within(d).getByRole('button', { name: /Spell 1 · Empty/ }))
    const taken = within(dialog()).getByRole('button', { name: /^Chain Lightning/ })
    expect(taken).toBeDisabled()
    expect(taken).toHaveTextContent('Held by Sir Lanon')
    expect(within(dialog()).getByRole('button', { name: /^Claw of Darkness/ })).toBeEnabled()
  })

  it('takes a custom item, and covers a custom hero’s mat entry', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const d = await openEquipment(user, 'Brenna')
    await user.click(within(d).getByRole('button', { name: /Hand 1 · Empty/ }))
    const add = within(dialog()).getByRole('button', { name: 'Equip' })
    expect(add).toBeDisabled()
    await user.type(within(dialog()).getByLabelText('Custom item'), 'Promo Blade')
    await user.click(add)
    expect(hero(2).equipment.hand[0]).toEqual({ kind: 'custom', name: 'Promo Blade' })
    expect(within(dialog()).getByText('Promo Blade')).toBeInTheDocument()
    expect(within(dialog()).getByText('Mat entry 1')).toHaveClass('line-through')
  })

  it('shows legendary set badges as a reminder without changing stats', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const d = await openEquipment(user, 'Sir Lanon')
    await user.click(within(d).getByRole('button', { name: /Hand 1 · Empty/ }))
    await user.click(within(dialog()).getByRole('button', { name: /^Great Axe of the Bear/ }))
    const sets = within(dialog()).getByRole('region', { name: 'Legendary sets' })
    expect(sets).toHaveTextContent('Bear 1/4 · No bonus yet')

    await user.click(within(dialog()).getByRole('button', { name: /Garb · Empty/ }))
    await user.click(within(dialog()).getByRole('button', { name: /^Studded Jerkin of the Bear/ }))
    expect(within(dialog()).getByRole('region', { name: 'Legendary sets' })).toHaveTextContent(
      'Bear 2/4 · Melee attacks +1.',
    )
    expect(hero(0).health).toBe(8)
  })

  it('announces equipment changes after Undo', async () => {
    const user = userEvent.setup()
    render(<App />)
    startGame()
    const d = await openEquipment(user, 'Sir Lanon')
    await user.click(within(d).getByRole('button', { name: /Trinket 1 · Empty/ }))
    await user.click(within(dialog()).getByRole('button', { name: /^Jade Figurine/ }))
    await user.click(within(dialog()).getByRole('button', { name: 'Close' }))
    expect(
      within(panel('Sir Lanon')).getByRole('button', {
        name: 'Equipment of Sir Lanon: 1 of 7 slots filled',
      }),
    ).toBeInTheDocument()

    act(() => undo())
    expect(hero(0).equipment.trinket).toEqual([null, null])
    expect(screen.getByText('Sir Lanon discarded Jade Figurine.')).toBeInTheDocument()
  })
})
