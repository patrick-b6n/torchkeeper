import { render, screen } from '@testing-library/react'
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

  it('switches screens by state', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Torch editor' }))

    expect(screen.getByRole('heading', { level: 2, name: 'Torch editor' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Torch editor' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('shows the dev-only styleguide with every icon', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Styleguide' }))

    expect(await screen.findByRole('heading', { level: 2, name: 'Styleguide' })).toBeInTheDocument()
    expect(screen.getByText('Enemy Action')).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Health' })).toBeInTheDocument()
  })

  it('starts the dev sample game from setup and shows the store sandbox', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(await screen.findByRole('button', { name: 'Start sample game (dev)' }))

    expect(await screen.findByText('Store sandbox')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Game' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('button', { name: 'Undo' })).toBeDisabled()
  })
})
