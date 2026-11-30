import type { CSSProperties, ReactNode } from 'react'

import { EnemyActionIcon, GoblinIcon, SkullIcon, TorchIcon } from '@/components/icons/icons'
import { HERO_COUNTS, type HeroCount, type TorchLayout, type TorchSpace } from '@/data'
import { startSpace } from '@/game'
import { localized } from '@/i18n/localized'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

type SpaceState = 'unused' | 'passed' | 'here' | 'ahead'

const CORNER_ICON: CSSProperties = { width: 16, height: 16 }

const TYPE_LABEL: Record<TorchSpace['type'], () => string> = {
  blank: m.torch_space_blank,
  goblin: m.alert_goblin_title,
  enemy: m.alert_enemy_title,
  skull: m.icon_skull,
}

/**
 * Where a space sits in the snake. Rows run left→right, right→left, left→right, as on the
 * mat; a shorter row hugs the side where the torch enters it.
 */
function gridPlace(layout: TorchLayout, space: TorchSpace): CSSProperties {
  const width = Math.max(...layout.rowLengths)
  const length = layout.rowLengths[space.row] ?? width
  const offset = space.row % 2 === 1 ? width - length : 0
  return { gridRow: space.row + 1, gridColumn: offset + space.column + 1 }
}

/** The direction the torch leaves a blank space in: on along the row, or down at its end. */
function arrow(layout: TorchLayout, space: TorchSpace): string {
  const next = layout.spaces[space.index + 1]
  if (!next) return ''
  if (next.row !== space.row) return '⌄'
  return space.row % 2 === 1 ? '‹' : '›'
}

function spaceIcon(space: TorchSpace, style?: CSSProperties): ReactNode {
  switch (space.type) {
    case 'goblin':
      return <GoblinIcon style={style} />
    case 'enemy':
      return <EnemyActionIcon style={style} />
    case 'skull':
      return <SkullIcon style={style} />
    default:
      return null
  }
}

function spaceLabel(space: TorchSpace, state: SpaceState, heroCount: HeroCount): string {
  const parts = [m.torch_space({ number: space.index + 1, type: TYPE_LABEL[space.type]() })]
  if (space.startFor.length > 0) {
    parts.push(m.torch_space_start({ counts: space.startFor.join(', ') }))
  }
  if (state === 'here') parts.push(m.torch_space_here())
  if (state === 'passed') parts.push(m.torch_space_burnt())
  if (state === 'unused') parts.push(m.torch_space_unused({ count: heroCount }))
  return parts.join(', ')
}

/**
 * The current act's track as the 3-row snake from the mat. Event spaces carry an icon
 * (goblin, enemy diamond, skull), the torch marker sits on the current space, and small
 * numbers mark the start spaces for 2, 3 and 4 heroes. Read-only: the torch is moved by
 * the buttons in `TorchPanel`.
 */
export function TorchTrack({
  layout,
  torch,
  heroCount,
  className,
}: {
  layout: TorchLayout
  torch: number
  heroCount: HeroCount
  className?: string
}) {
  const top = startSpace(layout, heroCount)
  const width = Math.max(...layout.rowLengths)

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <ol
        aria-label={m.torch_track_label({ act: localized(layout.name) })}
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${width}, minmax(0, 1fr))` }}
      >
        {layout.spaces.map((space) => {
          const state: SpaceState =
            space.index === torch
              ? 'here'
              : space.index < top
                ? 'unused'
                : space.index < torch
                  ? 'passed'
                  : 'ahead'
          return (
            <li
              key={space.index}
              style={gridPlace(layout, space)}
              aria-current={state === 'here' ? 'step' : undefined}
              data-type={space.type}
              data-state={state}
              className={cn(
                'relative flex aspect-square items-center justify-center rounded-[7px_5px_8px_4px] border-2 [&_svg]:size-[62%]',
                state === 'here'
                  ? 'z-10 border-torch-300 bg-torch-700/60 shadow-[0_0_0_2px_var(--ember),0_0_16px_var(--torch-500)]'
                  : space.type === 'skull'
                    ? 'border-health-dark bg-stone-900'
                    : 'border-stone-950/70 bg-stone-700',
                state === 'passed' && 'bg-stone-900 opacity-55',
                state === 'unused' &&
                  'bg-stone-950/60 [background-image:repeating-linear-gradient(135deg,transparent_0_5px,rgb(0_0_0/0.35)_5px_8px)] opacity-35',
              )}
            >
              <span className="sr-only">{spaceLabel(space, state, heroCount)}</span>
              <span aria-hidden className="contents">
                {state === 'here' ? (
                  <TorchIcon className="animate-flicker" />
                ) : (
                  (spaceIcon(space) ?? (
                    <span className="text-lg leading-none font-bold text-stone-300/70">
                      {arrow(layout, space)}
                    </span>
                  ))
                )}
                {state === 'here' && space.type !== 'blank' && (
                  <span className="absolute -right-1.5 -bottom-1.5 flex rounded-full bg-stone-950 p-0.5">
                    {/* Inline size: the tile's own [&_svg] size would win over a class. */}
                    {spaceIcon(space, CORNER_ICON)}
                  </span>
                )}
                {space.startFor.length > 0 && (
                  <span className="absolute -top-1.5 -left-1 flex gap-px">
                    {HERO_COUNTS.filter((c) => space.startFor.includes(c)).map((count) => (
                      <span
                        key={count}
                        className={cn(
                          'flex size-4 items-center justify-center rounded-full border text-[0.65rem] leading-none font-bold',
                          count === heroCount
                            ? 'border-ember bg-torch-300 text-ember'
                            : 'border-stone-950 bg-parchment-300 text-ink',
                        )}
                      >
                        {count}
                      </span>
                    ))}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>
      <p aria-hidden className="text-xs text-parchment-300/80 lg:landscape:hidden">
        {m.torch_start_legend()}
      </p>
    </div>
  )
}
