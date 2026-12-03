import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

/**
 * Health as a bar: −1, one cell per Health point with the value written inside, +1.
 * Only ±1 steps (#1). The value is not announced here; the caller announces changes with
 * the creature's name.
 */
export function HealthBar({
  label,
  value,
  max,
  onChange,
  className,
}: {
  label: string
  value: number
  max: number
  onChange: (next: number) => void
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
                'h-11 min-w-0 flex-1 rounded-[3px]',
                i < value
                  ? 'bg-linear-to-b from-[#e2463d] to-health-dark shadow-[inset_0_2px_0_rgb(255_255_255/0.25)]'
                  : 'bg-stone-500/35',
              )}
            />
          ))}
        </ol>
        <output className="pointer-events-none absolute inset-0 grid place-items-center font-banner text-2xl font-bold text-white tabular-nums [text-shadow:0_2px_0_rgb(0_0_0/0.7),0_0_3px_rgb(0_0_0/0.9)]">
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
