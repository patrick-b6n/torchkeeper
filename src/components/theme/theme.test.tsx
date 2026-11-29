import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'

import { HeartIcon } from '@/components/icons/icons'
import { ICON_NAMES, ICONS } from '@/components/icons/registry'

import { AlertCard } from './AlertCard'
import { ArtSlot } from './ArtSlot'
import { Counter } from './Counter'

function HealthCounter({ start = 3, max = 4 }: { start?: number; max?: number }) {
  const [value, setValue] = useState(start)
  return <Counter label="Health" icon={<HeartIcon />} value={value} max={max} onChange={setValue} />
}

describe('Counter', () => {
  it('steps by one and stops at max and min', async () => {
    const user = userEvent.setup()
    render(<HealthCounter start={3} max={4} />)
    const group = screen.getByRole('group', { name: 'Health' })
    const inc = screen.getByRole('button', { name: 'Increase Health' })
    const dec = screen.getByRole('button', { name: 'Decrease Health' })

    await user.click(inc)
    expect(group).toHaveTextContent('4 / of 4')
    expect(inc).toBeDisabled()

    for (let i = 0; i < 4; i++) await user.click(dec)
    expect(screen.getByRole('status')).toHaveTextContent(/^0/)
    expect(dec).toBeDisabled()
  })

  it('has no upper bound without max', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn<(next: number) => void>()
    render(<Counter label="Rounds" value={9} onChange={onChange} />)
    await user.click(screen.getByRole('button', { name: 'Increase Rounds' }))
    expect(onChange).toHaveBeenCalledWith(10)
  })

  it('has 56px-class buttons', () => {
    render(<HealthCounter />)
    expect(screen.getByRole('button', { name: 'Increase Health' })).toHaveClass('size-tap')
  })
})

describe('AlertCard', () => {
  it('stays open until it is dismissed', async () => {
    // The modal disables pointer events outside it; click there anyway.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const onDismiss = vi.fn<() => void>()
    render(
      <AlertCard open title="Goblins appear!" onDismiss={onDismiss}>
        Place a goblin.
      </AlertCard>,
    )
    const dialog = screen.getByRole('alertdialog', { name: 'Goblins appear!' })
    expect(dialog).toHaveAccessibleDescription('Place a goblin.')

    await user.click(document.body)
    expect(onDismiss).not.toHaveBeenCalled()

    await user.click(screen.getByRole('button', { name: 'Got it' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })
})

describe('ArtSlot', () => {
  it('falls back to the CSS/SVG look when no art file exists', () => {
    const { container } = render(<ArtSlot name="goblin-2" />)
    const slot = container.querySelector('[data-art-slot="goblin-2"]')
    expect(slot).toHaveAttribute('data-art', 'fallback')
    expect(slot?.querySelector('img')).toBeNull()
    expect(slot?.textContent).toBe('2')
  })

  it('is an image with a name only when alt is given', () => {
    render(<ArtSlot name="boss-dragon" alt="The dragon" />)
    expect(screen.getByRole('img', { name: 'The dragon' })).toBeInTheDocument()
  })
})

describe('icons', () => {
  it.each(ICON_NAMES)('%s is hidden without a title and named with one', (name) => {
    const { Icon, label } = ICONS[name]
    const { container, unmount } = render(<Icon />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
    unmount()

    render(<Icon title={label()} />)
    expect(screen.getByRole('img', { name: label() })).toBeInTheDocument()
  })
})
