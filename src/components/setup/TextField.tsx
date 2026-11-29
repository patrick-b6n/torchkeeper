import { useId, type ComponentProps } from 'react'

import { cn } from '@/lib/utils'

type TextFieldProps = Omit<ComponentProps<'input'>, 'onChange' | 'value'> & {
  label: string
  value: string
  onChange: (value: string) => void
  /** Shown after the label in a quieter style, e.g. "optional". */
  note?: string
}

/** A labelled text input for parchment panels, 56px tall. */
export function TextField({ label, value, onChange, note, className, ...props }: TextFieldProps) {
  const id = useId()
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <label
        htmlFor={id}
        className="font-banner text-lg font-bold tracking-wide text-ink uppercase"
      >
        {label}
        {note && (
          <span className="ml-2 font-sans text-sm font-normal tracking-normal text-ink-muted normal-case">
            {note}
          </span>
        )}
      </label>
      <input
        id={id}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-tap w-full min-w-0 rounded-md border-2 border-wood-900/60 bg-parchment-50 px-3 text-lg text-ink shadow-[inset_0_2px_3px_rgb(0_0_0/0.15)] placeholder:text-ink-muted"
        {...props}
      />
    </div>
  )
}
