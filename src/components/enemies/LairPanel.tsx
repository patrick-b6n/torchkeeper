import { HeartIcon } from '@/components/icons/icons'
import { Panel } from '@/components/theme/Panel'
import { Button } from '@/components/ui/button'
import { lairHeartSlots } from '@/data'
import { canEnterLair, type Game } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

/**
 * The Lair heart slots (#11): one per hero, like the Act 1 key mat. A defeated minion
 * fills one. Filled and empty slots differ in shape too (solid heart vs dashed outline),
 * and the count is there for screen readers, so colour is never the only signal.
 *
 * While the Lair is locked it sits in the enemy column. Once it can be entered,
 * `GameScreen` shows it as a full-width `bar` above the torch strip, with "Enter the Lair"
 * highlighted. `onEnter` opens the boss picker (#13).
 */
export function LairPanel({
  game,
  onEnter,
  bar = false,
}: {
  game: Game
  onEnter?: () => void
  bar?: boolean
}) {
  if (game.act !== 1) return null
  const slots = lairHeartSlots(game.heroCount)
  const filled = Math.min(game.lairFilled, slots)
  const open = canEnterLair(game)

  return (
    <Panel
      variant="stone"
      aria-label={m.lair_title()}
      title={<h3>{m.lair_title()}</h3>}
      titleTone="purple"
      className={cn('gap-3 p-3 pt-9 sm:p-4 sm:pt-9', bar && 'mt-3 pb-3 sm:pb-3')}
      data-open={open || undefined}
    >
      <div
        className={cn(
          'flex flex-col gap-3',
          bar && 'sm:flex-row sm:flex-wrap sm:items-center sm:justify-between',
        )}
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
        <p className="sr-only">{m.lair_progress({ filled, slots })}</p>
        <Button
          size="lg"
          variant={open ? 'default' : 'secondary'}
          className={cn(
            bar ? 'w-full sm:w-auto' : 'w-full',
            open && 'ring-4 ring-torch-300/70 ring-offset-2 ring-offset-stone-900',
          )}
          disabled={!open}
          onClick={onEnter}
        >
          {m.lair_enter()}
        </Button>
      </div>
    </Panel>
  )
}
