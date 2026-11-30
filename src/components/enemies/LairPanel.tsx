import { HeartIcon } from '@/components/icons/icons'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { lairHeartSlots } from '@/data'
import { isLairOpen, type Game } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

/**
 * The Lair heart slots (#11): one per hero, like the Act 1 key mat. A defeated minion
 * fills one. Filled and empty slots differ in shape too (solid heart vs dashed outline),
 * and the count is written out, so colour is never the only signal.
 *
 * "Enter the Lair" is enabled and highlighted once every slot is filled (while the game is
 * running). `onEnter` opens the boss picker (#13).
 */
export function LairPanel({ game, onEnter }: { game: Game; onEnter?: () => void }) {
  if (game.act !== 1) return null
  const slots = lairHeartSlots(game.heroCount)
  const filled = Math.min(game.lairFilled, slots)
  const open = isLairOpen(game) && game.status === 'playing'
  const progress = m.lair_progress({ filled, slots })

  return (
    <Panel
      variant="stone"
      aria-label={m.lair_title()}
      title={<h3>{m.lair_title()}</h3>}
      titleTone="purple"
      className="gap-3 p-3 pt-9 sm:p-4 sm:pt-9"
      data-open={open || undefined}
    >
      <ol aria-hidden="true" className="flex flex-wrap gap-2">
        {Array.from({ length: slots }, (_, i) => (
          <li
            key={i}
            className={cn(
              'grid size-14 place-items-center rounded-[12px_8px_13px_7px] border-2',
              i < filled
                ? 'border-health-dark bg-stone-800 shadow-[inset_0_0_10px_rgb(0_0_0/0.6)]'
                : 'border-dashed border-parchment-300/60 bg-stone-950/40',
            )}
          >
            {i < filled ? (
              <HeartIcon className="size-10" />
            ) : (
              <HeartIcon className="size-8 opacity-25 grayscale" />
            )}
          </li>
        ))}
      </ol>
      <p className="font-banner text-xl font-bold text-parchment-50">{progress}</p>
      <p className="text-sm text-parchment-300">
        {isLairOpen(game) ? m.lair_ready() : `${m.lair_hint()} ${m.lair_locked()}`}
      </p>
      <Button
        size="lg"
        variant={open ? 'default' : 'secondary'}
        className={cn(
          'w-full',
          open && 'ring-4 ring-torch-300/70 ring-offset-2 ring-offset-stone-900',
        )}
        disabled={!open}
        onClick={onEnter}
      >
        {m.lair_enter()}
      </Button>
    </Panel>
  )
}
