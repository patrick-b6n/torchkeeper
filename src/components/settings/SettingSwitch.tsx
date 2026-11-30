import { Switch } from 'radix-ui'
import { useId } from 'react'

import { m } from '@/paraglide/messages'

/**
 * One on/off setting: a label, a hint and a switch. The state is shown by the thumb
 * position and an "On"/"Off" word as well as colour.
 */
export function SettingSwitch({
  label,
  hint,
  note,
  checked,
  onCheckedChange,
}: {
  label: string
  hint: string
  /** Extra line, for example when the device can't do this. */
  note?: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}) {
  const id = useId()
  const hintId = `${id}-hint`

  return (
    <div className="flex min-h-tap items-center gap-4 py-2">
      <div className="flex min-w-0 flex-1 flex-col">
        <label htmlFor={id} className="cursor-pointer text-lg leading-tight font-bold text-ink">
          {label}
        </label>
        <p id={hintId} className="text-sm text-ink-muted">
          {hint}
          {note && <span className="mt-0.5 block font-semibold">{note}</span>}
        </p>
      </div>
      <Switch.Root
        id={id}
        checked={checked}
        onCheckedChange={onCheckedChange}
        aria-describedby={hintId}
        className="group flex min-h-tap shrink-0 cursor-pointer items-center gap-2 rounded-md px-1"
      >
        <span
          aria-hidden
          className="w-9 text-right font-banner text-lg font-bold text-ink uppercase"
        >
          {checked ? m.settings_on() : m.settings_off()}
        </span>
        <span
          aria-hidden
          className="relative flex h-9 w-16 items-center rounded-full border-2 border-wood-900 bg-stone-500 transition-colors group-data-[state=checked]:bg-torch-700 motion-reduce:transition-none"
        >
          <Switch.Thumb className="block size-7 translate-x-0.5 rounded-full border-2 border-wood-900 bg-parchment-50 shadow transition-transform data-[state=checked]:translate-x-7 motion-reduce:transition-none" />
        </span>
      </Switch.Root>
    </div>
  )
}
