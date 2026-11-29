import { ChevronRight } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'

import { DefenseIcon, DieIcon, FocusIcon, HeartIcon, SpeedIcon } from '@/components/icons/icons'
import { Counter } from '@/components/theme/Counter'
import { Button } from '@/components/ui/button'
import { isValidCustomHero, type CustomHeroInput } from '@/data'
import { m } from '@/paraglide/messages'

import {
  customHeroForm,
  NAME_MAX_LENGTH,
  toCustomHero,
  type CustomHeroForm as FormState,
  type OptionalStat,
} from './customHero'
import { TextField } from './TextField'

const OPTIONAL_FIELDS: { key: OptionalStat; label: () => string; icon: ReactNode }[] = [
  { key: 'speed', label: m.icon_speed, icon: <SpeedIcon /> },
  { key: 'defense', label: m.icon_defense, icon: <DefenseIcon /> },
  { key: 'str', label: m.setup_custom_dice_str, icon: <DieIcon kind="str" /> },
  { key: 'agi', label: m.setup_custom_dice_agi, icon: <DieIcon kind="agi" /> },
  { key: 'int', label: m.setup_custom_dice_int, icon: <DieIcon kind="int" /> },
]

/** Enter a hero that isn't in the base game: a name, max Health and max Focus are required. */
export function CustomHeroForm({
  initial,
  onSubmit,
  onBack,
}: {
  initial: CustomHeroInput | null
  onSubmit: (custom: CustomHeroInput) => void
  onBack: () => void
}) {
  const [form, setForm] = useState(() => customHeroForm(initial))
  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }))
  const custom = toCustomHero(form)
  const valid = isValidCustomHero(custom)
  const hintId = useId()
  const nameRef = useRef<HTMLInputElement>(null)
  // The form replaces the hero list inside the open dialog, so move focus to its first field.
  useEffect(() => nameRef.current?.focus(), [])

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSubmit(custom)
      }}
    >
      <TextField
        ref={nameRef}
        label={m.setup_custom_name()}
        value={form.name}
        maxLength={NAME_MAX_LENGTH}
        required
        autoComplete="off"
        onChange={(name) => update({ name })}
      />
      <div className="grid gap-5 sm:grid-cols-2">
        <Counter
          label={m.setup_custom_max_health()}
          icon={<HeartIcon />}
          tone="health"
          min={1}
          value={form.maxHealth}
          onChange={(maxHealth) => update({ maxHealth })}
        />
        <Counter
          label={m.setup_custom_max_focus()}
          icon={<FocusIcon />}
          tone="focus"
          min={1}
          value={form.maxFocus}
          onChange={(maxFocus) => update({ maxFocus })}
        />
      </div>
      <details className="group rounded-md border-2 border-wood-900/30 p-3">
        <summary className="flex min-h-tap cursor-pointer list-none items-center gap-2 font-banner text-lg font-bold tracking-wide uppercase [&::-webkit-details-marker]:hidden">
          <ChevronRight aria-hidden className="size-6 transition-transform group-open:rotate-90" />
          {m.setup_custom_more()}
        </summary>
        <p className="mb-4 text-ink-muted">{m.setup_custom_more_hint()}</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {OPTIONAL_FIELDS.map(({ key, label, icon }) => (
            <Counter
              key={key}
              label={label()}
              icon={icon}
              value={form[key]}
              onChange={(value) => update({ [key]: value })}
            />
          ))}
        </div>
      </details>
      {!valid && (
        <p id={hintId} className="text-ink">
          {m.setup_custom_name_required()}
        </p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <Button variant="wood" className="flex-1" onClick={onBack}>
          {m.setup_back()}
        </Button>
        <Button
          type="submit"
          className="flex-1"
          disabled={!valid}
          aria-describedby={valid ? undefined : hintId}
        >
          {m.setup_custom_use()}
        </Button>
      </div>
    </form>
  )
}
