import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

export type CounterTone = 'health' | 'focus' | 'torch' | 'neutral'

const TONE: Record<CounterTone, { filled: string; value: string }> = {
  health: { filled: 'bg-health text-white', value: 'text-health-dark' },
  focus: { filled: 'bg-focus-dark text-white', value: 'text-focus-dark' },
  torch: { filled: 'bg-torch-500 text-ember', value: 'text-torch-700' },
  neutral: { filled: 'bg-stone-700 text-parchment-50', value: 'text-ink' },
}

type CounterProps = {
  label: string
  value: number
  onChange: (next: number) => void
  icon?: ReactNode
  min?: number
  max?: number
  tone?: CounterTone
  /** Draw a row of numbered stone tiles (like a card's track) up to `max`. */
  showTrack?: boolean
  /**
   * Announce the value itself through a polite live region (default). Turn it off when the
   * caller announces changes with more context, e.g. the hero panels (#8).
   */
  live?: boolean
  className?: string
}

/** Which way the value last moved; nothing on first render. */
function useRoll(value: number): 'up' | 'down' | null {
  const [seen, setSeen] = useState(value)
  const [roll, setRoll] = useState<'up' | 'down' | null>(null)
  if (seen !== value) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen(value)
    setRoll(value > seen ? 'up' : 'down')
  }
  return roll
}

/**
 * A value with big −1 / +1 buttons. Only ±1 steps (#1): no chips, no tap-to-set.
 * Meant to sit on a parchment panel.
 */
export function Counter({
  label,
  value,
  onChange,
  icon,
  min = 0,
  max,
  tone = 'neutral',
  showTrack = false,
  live = true,
  className,
}: CounterProps) {
  const atMin = value <= min
  const atMax = max !== undefined && value >= max
  const t = TONE[tone]
  const roll = useRoll(value)

  return (
    <fieldset className={cn('m-0 flex min-w-0 flex-col gap-2 border-0 p-0', className)}>
      <legend className="mb-2 flex items-center gap-2 font-banner text-xl font-bold tracking-wide uppercase">
        {icon && <span className="[&_svg]:size-7">{icon}</span>}
        {label}
      </legend>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="icon"
          className="text-3xl"
          aria-label={m.counter_decrease({ label })}
          disabled={atMin}
          onClick={() => onChange(Math.max(min, value - 1))}
        >
          −1
        </Button>
        <output
          aria-live={live ? 'polite' : 'off'}
          className={cn(
            'min-w-16 flex-1 text-center font-banner font-bold whitespace-nowrap tabular-nums',
            t.value,
          )}
        >
          {/* Keyed by the value, so the new number rolls in from the side it moved to. */}
          <span
            key={value}
            className={cn(
              'inline-block text-5xl leading-none',
              roll === 'up' && 'animate-roll-up',
              roll === 'down' && 'animate-roll-down',
            )}
          >
            {value}
          </span>
          {max !== undefined && (
            <span className="text-2xl text-ink-muted">
              <span aria-hidden="true"> / </span>
              <span className="sr-only"> {m.counter_of()} </span>
              {max}
            </span>
          )}
        </output>
        <Button
          variant="secondary"
          size="icon"
          className="text-3xl"
          aria-label={m.counter_increase({ label })}
          disabled={atMax}
          onClick={() => onChange(max === undefined ? value + 1 : Math.min(max, value + 1))}
        >
          +1
        </Button>
      </div>
      {showTrack && max !== undefined && (
        <ol aria-hidden="true" className="flex flex-wrap gap-0.5">
          {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
            <li
              key={n}
              className={cn(
                'grid h-7 max-w-9 min-w-5 flex-1 place-items-center rounded-[6px_4px_7px_3px] font-banner text-base font-bold shadow-[inset_0_-2px_0_rgb(0_0_0/0.3)]',
                n <= value ? t.filled : 'bg-stone-500/40 text-ink-muted',
              )}
            >
              {n}
            </li>
          ))}
        </ol>
      )}
    </fieldset>
  )
}
