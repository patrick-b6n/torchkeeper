import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

const FILLED = {
  health:
    'bg-linear-to-b from-[#e2463d] to-health-dark shadow-[inset_0_2px_0_rgb(255_255_255/0.25)]',
  focus: 'bg-linear-to-b from-focus to-focus-dark shadow-[inset_0_2px_0_rgb(255_255_255/0.25)]',
} as const

/**
 * Health (or a hero's Focus) as a bar: −1, one cell per point with the value written
 * inside, +1. Only ±1 steps (#1). `icon` sits at the left end of the bar, so two bars on
 * one card tell apart by more than colour. The value is not announced here; the caller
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
      <div className="relative min-w-0 flex-1">
        <ol
          aria-hidden="true"
          className="flex gap-0.5 rounded-lg bg-stone-950 p-1 shadow-[inset_0_2px_6px_rgb(0_0_0/0.6)]"
        >
          {Array.from({ length: max }, (_, i) => (
            <li
              key={i}
              className={cn(
                'h-11 min-w-0 flex-1 rounded-[2px] first:rounded-l-[calc(var(--radius-lg)-0.25rem)] last:rounded-r-[calc(var(--radius-lg)-0.25rem)]',
                i < value ? FILLED[tone] : 'bg-stone-500/35',
              )}
            />
          ))}
        </ol>
        {icon && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-2 grid place-items-center drop-shadow-[0_2px_1px_rgb(0_0_0/0.8)] [&_svg]:size-7"
          >
            {icon}
          </span>
        )}
        <output
          aria-live="off"
          className="pointer-events-none absolute inset-0 grid place-items-center font-banner text-2xl font-bold text-white tabular-nums [text-shadow:0_2px_0_rgb(0_0_0/0.7),0_0_3px_rgb(0_0_0/0.9)]"
        >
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
