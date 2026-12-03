import { ChevronLeft } from 'lucide-react'
import { Dialog } from 'radix-ui'
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from 'react'

import { heroName } from '@/components/hero/heroView'
import {
  DieIcon,
  FocusIcon,
  GarbSlotIcon,
  HandSlotIcon,
  SatchelIcon,
  SpellSlotIcon,
  TrinketSlotIcon,
  type IconProps,
} from '@/components/icons/icons'
import { TextField } from '@/components/setup/TextField'
import { Banner } from '@/components/theme/Banner'
import { CloseButton } from '@/components/theme/CloseButton'
import { Button } from '@/components/ui/button'
import { EQUIPMENT_SLOTS } from '@/data'
import {
  CUSTOM_ITEM_MAX_LENGTH,
  discardItem,
  EQUIPMENT_SLOT_TYPES,
  equipItem,
  equippedCount,
  findCard,
  legendarySets,
  swapHands,
  type EquipmentSlotType,
  type EquippedItem,
  type Game,
  type HeroState,
} from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'
import { useGameStore } from '@/store/game'

import {
  cardsFor,
  cardView,
  describeEquipmentChanges,
  matEntries,
  matEntryName,
  PICK_TITLE,
  SLOT_LABEL,
  type CardView,
} from './equipmentView'

const SLOT_ICON: Record<EquipmentSlotType, (props: IconProps) => ReactNode> = {
  hand: HandSlotIcon,
  garb: GarbSlotIcon,
  trinket: TrinketSlotIcon,
  spell: SpellSlotIcon,
}

const TOTAL_SLOTS = EQUIPMENT_SLOT_TYPES.reduce((sum, slot) => sum + EQUIPMENT_SLOTS[slot], 0)

const TILE =
  'flex min-h-tap w-full flex-col gap-1 rounded-[12px_8px_13px_7px] border-2 border-wood-900/50 bg-parchment-50/60 p-2.5 text-left text-ink shadow-[0_2px_0_rgb(0_0_0/0.2)]'
const TILE_BUTTON = cn(
  TILE,
  'cursor-pointer transition-[filter,transform] hover:brightness-105 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-55 disabled:saturate-50 aria-pressed:border-torch-700 aria-pressed:bg-torch-300/40',
)
const CHIP =
  'inline-flex shrink-0 items-center rounded px-2 py-0.5 font-banner text-sm leading-tight font-bold tracking-wide uppercase'

type View = { kind: 'slots' } | { kind: 'pick'; slot: EquipmentSlotType; index: number }

const slotKey = (slot: EquipmentSlotType, index: number) => `${slot}-${index}`

/**
 * The equipment button in a hero panel and the dialog it opens. The dialog lists the
 * hero's slots (2 Hand, 1 Garb, 2 Trinket, 2 Spell) with the mat entries under the Hand
 * slots and the legendary set reminders. Tapping an empty slot opens the card picker.
 * Every equip, discard and hand swap is one undo step.
 */
export function EquipmentButton({ hero, className }: { hero: HeroState; className?: string }) {
  const [open, setOpen] = useState(false)
  const name = heroName(hero)
  const count = equippedCount(hero)
  const bonuses = legendarySets(hero).filter((s) => s.bonus)

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          variant="wood"
          className={cn('relative min-w-tap gap-1 px-2', className)}
          aria-label={m.equip_open_label({ name, count, total: TOTAL_SLOTS })}
          title={m.equip_open()}
        >
          <SatchelIcon className="size-7" />
          <span aria-hidden="true" className="text-xl tabular-nums">
            {count}
          </span>
          {bonuses.length > 0 && (
            <span
              aria-hidden="true"
              className="absolute -top-2 -right-2 rounded-full border-2 border-wood-900 bg-torch-300 px-1.5 text-sm leading-5 text-ember"
            >
              ★{bonuses.length > 1 ? bonuses.length : ''}
            </span>
          )}
        </Button>
      </Dialog.Trigger>
      {open && <EquipmentDialogContent hero={hero} name={name} />}
    </Dialog.Root>
  )
}

function EquipmentDialogContent({ hero, name }: { hero: HeroState; name: string }) {
  const apply = useGameStore((s) => s.apply)
  const game = useGameStore((s) => s.game)
  const [view, setView] = useState<View>({ kind: 'slots' })
  const [message, setMessage] = useState('')
  const [focusKey, setFocusKey] = useState<string | null>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  // Put the focus back on the slot that just changed, so keyboard users don't get lost.
  useEffect(() => {
    if (!bodyRef.current) return
    if (view.kind === 'pick') {
      bodyRef.current.scrollTop = 0
      bodyRef.current.querySelector<HTMLElement>('[data-pick-first]')?.focus()
      return
    }
    if (!focusKey) return
    bodyRef.current.querySelector<HTMLElement>(`[data-slot-key="${focusKey}"]`)?.focus()
  }, [view, focusKey])

  const run = (action: (g: Game) => Game, focus: string | null) => {
    apply(action)
    const after = useGameStore.getState().game?.heroes.find((h) => h.seat === hero.seat)
    if (after && after !== hero) setMessage(describeEquipmentChanges(name, hero, after).join(' '))
    setFocusKey(focus)
  }

  const equip = (slot: EquipmentSlotType, index: number, item: EquippedItem) => {
    run((g) => equipItem(g, hero.seat, slot, index, item), slotKey(slot, index))
    setView({ kind: 'slots' })
  }

  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-50 bg-stone-950/80 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <Dialog.Content
        aria-describedby={undefined}
        className={cn(
          'fixed top-1/2 left-1/2 z-50 flex max-h-[calc(100dvh-1.5rem)] w-[min(calc(100vw-1.5rem),48rem)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-[18px_12px_20px_11px/13px_19px_11px_18px] tk-parchment',
          'data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95',
        )}
      >
        <div className="flex items-center justify-between gap-2 border-b-2 border-wood-900/30 p-3">
          {view.kind === 'pick' ? (
            <Button
              variant="wood"
              className="px-3"
              onClick={() => {
                setFocusKey(slotKey(view.slot, view.index))
                setView({ kind: 'slots' })
              }}
            >
              <ChevronLeft aria-hidden />
              {m.equip_back()}
            </Button>
          ) : null}
          <Banner tone="ochre" className="min-w-0 text-xl">
            <Dialog.Title asChild>
              <span className="min-w-0 break-words">
                {view.kind === 'pick' ? PICK_TITLE[view.slot]() : m.equip_title({ name })}
              </span>
            </Dialog.Title>
          </Banner>
          <Dialog.Close asChild>
            <CloseButton label={m.equip_close()} />
          </Dialog.Close>
        </div>
        <div ref={bodyRef} className="overflow-y-auto overscroll-contain p-3 sm:p-4">
          {view.kind === 'pick' ? (
            <CardPicker
              game={game}
              hero={hero}
              slot={view.slot}
              index={view.index}
              onPick={(item) => equip(view.slot, view.index, item)}
            />
          ) : (
            <SlotsView
              hero={hero}
              onPick={(slot, index) => setView({ kind: 'pick', slot, index })}
              onDiscard={(slot, index) =>
                run((g) => discardItem(g, hero.seat, slot, index), slotKey(slot, index))
              }
              onSwapHands={(index) =>
                run((g) => swapHands(g, hero.seat), slotKey('hand', index === 0 ? 1 : 0))
              }
            />
          )}
        </div>
        <output aria-live="polite" aria-atomic="true" className="sr-only">
          {message}
        </output>
      </Dialog.Content>
    </Dialog.Portal>
  )
}

function SetBadges({ hero }: { hero: HeroState }) {
  const sets = legendarySets(hero)
  if (sets.length === 0) return null
  return (
    <section aria-label={m.equip_sets()} className="flex flex-col gap-1.5">
      <ul className="flex flex-wrap gap-2">
        {sets.map(({ set, count, total, bonus }) => (
          <li
            key={set.id}
            className={cn(
              'rounded-md border-2 px-2.5 py-1 text-base leading-snug',
              bonus
                ? 'border-torch-700 bg-torch-300/45 font-semibold'
                : 'border-wood-900/40 bg-parchment-50/50',
            )}
          >
            <span className="font-banner text-lg font-bold tracking-wide uppercase">
              {bonus && <span aria-hidden="true">★ </span>}
              {m.equip_set_badge({ set: localized(set.name), count, total })}
            </span>
            {' · '}
            {bonus ? localized(bonus) : m.equip_set_none()}
          </li>
        ))}
      </ul>
      <p className="text-sm text-ink-muted">{m.equip_set_reminder()}</p>
    </section>
  )
}

function SlotsView({
  hero,
  onPick,
  onDiscard,
  onSwapHands,
}: {
  hero: HeroState
  onPick: (slot: EquipmentSlotType, index: number) => void
  onDiscard: (slot: EquipmentSlotType, index: number) => void
  onSwapHands: (index: number) => void
}) {
  return (
    <div className="flex flex-col gap-4">
      <SetBadges hero={hero} />
      {EQUIPMENT_SLOT_TYPES.map((slot) => (
        <SlotGroup key={slot} slot={slot}>
          {hero.equipment[slot].map((item, index) => (
            <li key={index} className="min-w-0">
              {item ? (
                <FilledSlot
                  hero={hero}
                  slot={slot}
                  index={index}
                  item={item}
                  onReplace={() => onPick(slot, index)}
                  onDiscard={() => onDiscard(slot, index)}
                  onSwapHands={() => onSwapHands(index)}
                />
              ) : (
                <EmptySlot
                  hero={hero}
                  slot={slot}
                  index={index}
                  onPick={() => onPick(slot, index)}
                />
              )}
            </li>
          ))}
        </SlotGroup>
      ))}
    </div>
  )
}

function SlotGroup({ slot, children }: { slot: EquipmentSlotType; children: ReactNode }) {
  const id = useId()
  const Icon = SLOT_ICON[slot]
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1.5">
      <h3
        id={id}
        className="flex items-center gap-1.5 font-banner text-xl font-bold tracking-wide text-ink uppercase"
      >
        <Icon className="size-7" />
        {SLOT_LABEL[slot]()}
      </h3>
      <ul className="grid gap-2 sm:grid-cols-2">{children}</ul>
    </section>
  )
}

/** "Hand 1", "Spell 2"; the Garb slot is just "Garb". */
function slotName(slot: EquipmentSlotType, index: number): string {
  return EQUIPMENT_SLOTS[slot] > 1
    ? m.equip_slot_label({ slot: SLOT_LABEL[slot](), number: index + 1 })
    : SLOT_LABEL[slot]()
}

function MatEntry({ hero, index, covered }: { hero: HeroState; index: number; covered: boolean }) {
  const entry = matEntries(hero)?.[index]
  return (
    <span
      className={cn(
        'flex flex-col gap-0.5 rounded-md border-2 border-dashed border-wood-900/35 px-2 py-1',
        covered && 'bg-stone-500/15 text-ink-muted opacity-70 grayscale',
      )}
    >
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
        <span
          className={cn(
            'font-banner text-lg leading-tight font-bold',
            covered && 'line-through decoration-2',
          )}
        >
          {matEntryName(hero, index)}
        </span>
        {covered && (
          <span className={cn(CHIP, 'bg-stone-700 text-parchment-50')}>{m.equip_covered()}</span>
        )}
      </span>
      {entry && <span className="text-sm leading-snug">{localized(entry.effect)}</span>}
    </span>
  )
}

function EmptySlot({
  hero,
  slot,
  index,
  onPick,
}: {
  hero: HeroState
  slot: EquipmentSlotType
  index: number
  onPick: () => void
}) {
  return (
    <button
      type="button"
      data-slot-key={slotKey(slot, index)}
      className={TILE_BUTTON}
      onClick={onPick}
    >
      <span className="flex w-full flex-wrap items-baseline justify-between gap-x-2">
        <span className="font-banner text-base font-bold tracking-wide text-ink-muted uppercase">
          {slotName(slot, index)} · {m.equip_empty()}
        </span>
        <span className="text-sm font-semibold text-torch-700">{m.equip_empty_hint()}</span>
      </span>
      {slot === 'hand' && (
        <>
          <MatEntry hero={hero} index={index} covered={false} />
          <span className="text-sm text-ink-muted">{m.equip_hand_hint()}</span>
        </>
      )}
    </button>
  )
}

function CardDetails({ card }: { card: CardView }) {
  return (
    <>
      <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
        <span className="font-banner text-xl leading-tight font-bold">{card.name}</span>
        {card.legendarySet && (
          <span className={cn(CHIP, 'bg-torch-700 text-parchment-50')}>
            {m.equip_legendary({ set: card.legendarySet })}
          </span>
        )}
        {card.check && card.check.die !== 'any' && (
          <span className="flex items-center gap-0.5 font-banner text-lg font-bold">
            <DieIcon kind={card.check.die} className="size-5" />
            {card.check.target}+
          </span>
        )}
        {card.check?.die === 'any' && (
          <span className="font-banner text-lg font-bold">
            {m.hero_check_any_short()} {card.check.target}+
          </span>
        )}
        {card.focusCost !== undefined && (
          <span className="flex items-center gap-0.5 font-banner text-lg font-bold text-focus-dark">
            <FocusIcon className="size-5" />
            <span className="sr-only">{m.equip_spell_cost({ cost: card.focusCost })}</span>
            <span aria-hidden="true">{card.focusCost}</span>
          </span>
        )}
      </span>
      <span className="text-sm leading-snug">{card.summary}</span>
    </>
  )
}

function FilledSlot({
  hero,
  slot,
  index,
  item,
  onReplace,
  onDiscard,
  onSwapHands,
}: {
  hero: HeroState
  slot: EquipmentSlotType
  index: number
  item: EquippedItem
  onReplace: () => void
  onDiscard: () => void
  onSwapHands: () => void
}) {
  const card = item.kind === 'card' ? cardView(item.id) : null
  const other = index === 0 ? 1 : 0
  return (
    <div
      data-slot-key={slotKey(slot, index)}
      tabIndex={-1}
      className={cn(TILE, 'border-wood-900 bg-parchment-50/90')}
    >
      <span className="font-banner text-base font-bold tracking-wide text-ink-muted uppercase">
        {slotName(slot, index)}
      </span>
      {card ? (
        <CardDetails card={card} />
      ) : (
        <span className="flex flex-wrap items-center gap-2">
          <span className="font-banner text-xl leading-tight font-bold">
            {item.kind === 'custom' ? item.name : ''}
          </span>
          <span className={cn(CHIP, 'bg-stone-700 text-parchment-50')}>
            {m.equip_custom_badge()}
          </span>
        </span>
      )}
      {slot === 'hand' && <MatEntry hero={hero} index={index} covered />}
      <span className="mt-1 flex flex-wrap gap-2">
        <Button variant="wood" className="flex-1 px-3" onClick={onReplace}>
          {m.equip_replace()}
        </Button>
        <Button variant="destructive" className="flex-1 px-3" onClick={onDiscard}>
          {m.equip_discard()}
        </Button>
        {slot === 'hand' && (
          <Button
            variant="wood"
            className="h-auto w-full px-3 py-1 whitespace-normal normal-case"
            onClick={onSwapHands}
          >
            {hero.equipment.hand[other]
              ? m.equip_swap_both()
              : m.equip_swap_hands({ entry: matEntryName(hero, other) })}
          </Button>
        )}
      </span>
    </div>
  )
}

function CardPicker({
  game,
  hero,
  slot,
  index,
  onPick,
}: {
  game: Game | null
  hero: HeroState
  slot: EquipmentSlotType
  index: number
  onPick: (item: EquippedItem) => void
}) {
  const current = hero.equipment[slot][index]
  const [custom, setCustom] = useState(current?.kind === 'custom' ? current.name : '')
  const cards = cardsFor(slot)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (custom.trim()) onPick({ kind: 'custom', name: custom })
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="text-base text-ink">
        <span className="font-semibold">{slotName(slot, index)}</span>
        {slot === 'hand' && <> · {m.equip_pick_covers({ entry: matEntryName(hero, index) })}</>}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {cards.map((card, i) => {
          const where = game ? findCard(game, card.id) : null
          const here = where?.seat === hero.seat && where.slot === slot && where.index === index
          const holder =
            where && !here ? game?.heroes.find((h) => h.seat === where.seat) : undefined
          const note = here
            ? m.equip_in_slot()
            : holder
              ? holder.seat === hero.seat
                ? m.equip_held_here()
                : m.equip_held_by({ name: heroName(holder) })
              : null
          return (
            <li key={card.id} className="min-w-0">
              <button
                type="button"
                className={TILE_BUTTON}
                disabled={Boolean(holder)}
                aria-pressed={here || undefined}
                data-pick-first={i === 0 || undefined}
                onClick={() => onPick({ kind: 'card', id: card.id })}
              >
                <CardDetails card={card} />
                {note && (
                  <span className={cn(CHIP, 'self-start bg-stone-700 text-parchment-50')}>
                    {note}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
      <form
        onSubmit={submit}
        className="flex flex-col gap-2 rounded-md border-2 border-dashed border-wood-900/40 p-3"
      >
        <p className="font-semibold text-ink">{m.equip_custom_title()}</p>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <TextField
            label={m.equip_custom_name()}
            value={custom}
            onChange={setCustom}
            maxLength={CUSTOM_ITEM_MAX_LENGTH}
            className="flex-1"
          />
          <Button type="submit" disabled={!custom.trim()}>
            {m.equip_custom_add()}
          </Button>
        </div>
      </form>
    </div>
  )
}
