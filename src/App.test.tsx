import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { useUiStore } from '@/store/ui'

import App from './App'

afterEach(() => {
  useUiStore.getState().setView('setup')
})

describe('App shell', () => {
  it('starts on the Setup screen', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 2, name: 'Setup' })).toBeInTheDocument()
  })

  it('has a one-row header: the title and the menu, Undo only on the game screen', () => {
    render(<App />)
    const header = screen.getByRole('banner')
    expect(header).toHaveClass('h-16')
    expect(within(header).getByRole('heading', { level: 1, name: 'Torchkeeper' })).toBeVisible()
    expect(within(header).getByRole('button', { name: 'Menu' })).toHaveClass('min-h-tap')
    expect(within(header).queryByRole('button', { name: 'Undo' })).not.toBeInTheDocument()
  })

  it('switches screens by state', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Torch editor' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Torch editor' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Menu' }))
    expect(screen.getByRole('menuitemradio', { name: 'Torch editor' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
  })

  it('shows the dev-only styleguide with every icon', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Menu' }))
    await user.click(screen.getByRole('menuitemradio', { name: 'Styleguide' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Styleguide' })).toBeInTheDocument()
    expect(screen.getByText('Enemy Action')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Health' })).toBeInTheDocument()
  })
})
