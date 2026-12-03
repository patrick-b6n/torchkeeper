import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

const FILLED = {
  health:
    'bg-linear-to-b from-health-light to-health-dark shadow-[inset_0_2px_0_rgb(255_255_255/0.25)]',
  focus: 'bg-linear-to-b from-focus to-focus-dark shadow-[inset_0_2px_0_rgb(255_255_255/0.25)]',
} as const

type BarChange = { kind: 'hit' | 'heal'; cells: number[]; n: number }

/**
 * The last change of the value, so the bar can shake, drain or refill the cells and float
 * the amount. Nothing plays on first render; a new `max` (another creature) resets it.
 */
function useBarChange(value: number, max: number): BarChange | null {
  const [seen, setSeen] = useState({ value, max })
  const [change, setChange] = useState<BarChange | null>(null)
  if (seen.value !== value || seen.max !== max) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen({ value, max })
    if (seen.max !== max) setChange(null)
    else {
      const low = Math.min(seen.value, value)
      const cells = Array.from({ length: Math.abs(value - seen.value) }, (_, i) => low + i)
      setChange({ kind: value < seen.value ? 'hit' : 'heal', cells, n: (change?.n ?? 0) + 1 })
    }
  }
  return change
}

/**
 * Health (or a hero's Focus) as a bar: −1, one cell per point with the value written
 * inside, +1. Only ±1 steps (#1). `icon` sits right before the value, so two bars on one
 * card tell apart by more than colour. The value is not announced here; the caller
 * announces changes with the creature's name.
 */
export function HealthBar({
  label,
  value,
  max,
  onChange,
  tone = 'health',
  icon,
  className,
}: {
  label: string
  value: number
  max: number
  onChange: (next: number) => void
  tone?: keyof typeof FILLED
  icon?: ReactNode
  className?: string
}) {
  const change = useBarChange(value, max)
  return (
    <fieldset className={cn('m-0 flex min-w-0 items-center gap-2 border-0 p-0', className)}>
      <legend className="sr-only">{label}</legend>
      <Button
        variant="secondary"
        size="icon"
        className="text-3xl"
        aria-label={m.counter_decrease({ label })}
        disabled={value <= 0}
        onClick={() => onChange(Math.max(0, value - 1))}
      >
        −1
      </Button>
      <div
        className={cn(
          'relative min-w-0 flex-1',
          change?.kind === 'hit' && (change.n % 2 ? 'animate-shake-a' : 'animate-shake-b'),
        )}
      >
        <ol
          aria-hidden="true"
          className="flex gap-0.5 rounded-md bg-stone-950 p-1 shadow-[inset_0_2px_6px_rgb(0_0_0/0.6)]"
        >
          {Array.from({ length: max }, (_, i) => (
            <li
              key={i}
              className={cn(
                'h-12 min-w-0 flex-1 rounded-[2px] first:rounded-l-[calc(var(--radius-md)-0.25rem)] last:rounded-r-[calc(var(--radius-md)-0.25rem)]',
                i < value ? FILLED[tone] : 'bg-stone-500/35',
                change?.cells.includes(i) &&
                  (change.kind === 'hit' ? 'animate-drain' : 'animate-fill'),
              )}
            />
          ))}
        </ol>
        {change && (
          <span
            key={change.n}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -top-2 right-3 animate-float-up font-display text-3xl font-black [text-shadow:0_2px_0_rgb(0_0_0/0.8)]',
              change.kind === 'hit' ? 'text-health-light' : 'text-torch-300',
            )}
          >
            {change.kind === 'hit' ? '−' : '+'}
            {change.cells.length}
          </span>
        )}
        <output
          aria-live="off"
          className="pointer-events-none absolute inset-0 flex items-center justify-center gap-1.5 font-banner text-2xl font-bold text-white tabular-nums [text-shadow:0_2px_0_rgb(0_0_0/0.7),0_0_3px_rgb(0_0_0/0.9)]"
        >
          {icon && (
            <span
              aria-hidden="true"
              className="grid place-items-center drop-shadow-[0_2px_1px_rgb(0_0_0/0.8)] [&_svg]:size-7"
            >
              {icon}
            </span>
          )}
          <span>
            {value}
            <span aria-hidden="true"> / </span>
            <span className="sr-only"> {m.counter_of()} </span>
            {max}
          </span>
        </output>
      </div>
      <Button
        variant="secondary"
        size="icon"
        className="text-3xl"
        aria-label={m.counter_increase({ label })}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
      >
        +1
      </Button>
    </fieldset>
  )
}
