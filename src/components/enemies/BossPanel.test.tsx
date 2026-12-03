import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from '@/App'
import { TORCH_LAYOUTS } from '@/data'
import { startSpace } from '@/game'
import { undo, useGameStore } from '@/store/game'
import { useUiStore } from '@/store/ui'

const TWO = { seats: [{ heroId: 'sir-lanon' }, { heroId: 'wyn' }] }

/** A 2-hero game in Act 1 with the torch at 12 and every Lair slot filled. */
function start() {
  act(() => {
    useGameStore.getState().startGame(TWO)
    useGameStore.getState().applyQuietly((g) => ({ ...g, torch: 12, lairFilled: 2 }))
    useUiStore.getState().setView('game')
  })
}

const game = () => useGameStore.getState().game!
const steps = () => useGameStore.temporal.getState().pastStates.length
const boss = () => screen.getByRole('region', { name: 'Dragon' })
const damage = () => within(boss()).getByRole('button', { name: 'Boss −1 Health' })
const heal = () => within(boss()).getByRole('button', { name: 'Boss +1 Health' })

async function enter(user: ReturnType<typeof userEvent.setup>, name = /^Dragon/) {
  await user.click(screen.getByRole('button', { name: 'Enter the Lair' }))
  const dialog = await screen.findByRole('dialog', { name: 'Enter the Lair: which boss?' })
  await user.click(within(dialog).getByRole('button', { name }))
}

afterEach(() => {
  act(() => {
    useGameStore.getState().clearGame()
    useUiStore.getState().setView('setup')
  })
  localStorage.clear()
})

describe('boss panel', () => {
  it('Enter the Lair offers the 6 bosses and enters Act 2 in one undo step', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    await user.click(screen.getByRole('button', { name: 'Enter the Lair' }))
    const dialog = await screen.findByRole('dialog', { name: 'Enter the Lair: which boss?' })
    expect(within(dialog).getAllByRole('button', { name: /Altars? on/ })).toHaveLength(6)
    await user.click(within(dialog).getByRole('button', { name: /^Dragon/ }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(game()).toMatchObject({ act: 2, torch: startSpace(TORCH_LAYOUTS[2], 2) })
    expect(game().boss).toMatchObject({ id: 'dragon', markers: [8, 8] })
    expect(steps()).toBe(1)
    expect(screen.queryByRole('region', { name: 'Lair' })).not.toBeInTheDocument()
    const health = within(boss()).getByRole('region', { name: 'Health' })
    expect(health).toHaveTextContent('16 / of 16')
    expect(health).toHaveTextContent('Marker 1: 8')
    expect(boss()).toHaveTextContent('MeleeAttack +4')
    expect(boss()).toHaveTextContent('Spell−2 Focus')
    expect(screen.getByRole('heading', { name: 'Dragon' })).toHaveFocus()

    // The abilities are behind the spell button.
    expect(boss()).not.toHaveTextContent('Inferno:')
    await user.click(within(boss()).getByRole('button', { name: 'Abilities of Dragon' }))
    const abilities = screen.getByRole('dialog', { name: 'Dragon' })
    expect(abilities).toHaveTextContent('Inferno:')
    expect(abilities).toHaveTextContent('Scorch:')
    await user.click(within(abilities).getByRole('button', { name: 'Close' }))

    act(() => undo())
    expect(game()).toMatchObject({ act: 1, torch: 12, boss: null })
    expect(screen.getByRole('button', { name: 'Enter the Lair' })).toBeEnabled()
  })

  it('−1 stops at the uncovered altar until its altar marker is placed', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    await enter(user)

    for (let i = 0; i < 8; i++) await user.click(damage())
    expect(game().boss!.markers).toEqual([4, 4])
    expect(damage()).toBeDisabled()
    expect(boss()).toHaveTextContent('Marker 1: 4 · stopped')

    const place = within(boss()).getByRole('button', { name: 'Place altar marker on 3' })
    await user.click(place)
    expect(game().boss!.coveredAltars).toEqual([3])
    expect(screen.getByText('Altar marker placed on 3.')).toBeInTheDocument()
    expect(damage()).toBeEnabled()
    // No altar left ahead: the button is gone.
    expect(
      within(boss()).queryByRole('button', { name: /^Place altar marker/ }),
    ).not.toBeInTheDocument()

    await user.click(damage())
    expect(game().boss!.markers).toEqual([3, 4])
    expect(screen.getByText('Dragon: marker 1 at 3.')).toBeInTheDocument()

    await user.click(heal())
    expect(game().boss!.markers).toEqual([4, 4])

    // Undo takes the altar marker back too.
    act(() => undo())
    act(() => undo())
    act(() => undo())
    expect(game().boss!.coveredAltars).toEqual([])
  })

  it('the last hit wins the game and shows the victory alert; Undo takes it back', async () => {
    const user = userEvent.setup()
    render(<App />)
    start()
    await enter(user)
    act(() =>
      useGameStore
        .getState()
        .applyQuietly((g) => ({ ...g, boss: { ...g.boss!, markers: [0, 1], coveredAltars: [3] } })),
    )
    await user.click(damage())
    expect(game().status).toBe('victory')
    const alert = await screen.findByRole('alertdialog')
    expect(alert).toHaveTextContent('Victory')
    expect(alert).toHaveTextContent('Dragon is defeated')

    await user.click(within(alert).getByRole('button', { name: 'Undo' }))
    expect(game().status).toBe('playing')
    expect(game().boss!.markers).toEqual([0, 1])
  })
})
