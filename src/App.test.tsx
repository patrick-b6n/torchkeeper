import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import App from './App'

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
})
