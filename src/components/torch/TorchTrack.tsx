import { useState, type CSSProperties, type ReactNode } from 'react'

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

/** Blank spaces point on to the next space; the track runs left to right in play order. */
function arrow(layout: TorchLayout, space: TorchSpace): string {
  return layout.spaces[space.index + 1] ? '›' : ''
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
 * The spaces the torch just left when it moved forward, so they can flash and char once.
 * Nothing chars on load, on a new act or when the torch goes back (Undo, the manual fix).
 */
function useJustBurnt(layout: TorchLayout, torch: number): number[] {
  const [seen, setSeen] = useState({ layout, torch })
  const [burnt, setBurnt] = useState<number[]>([])
  if (seen.layout !== layout || seen.torch !== torch) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen({ layout, torch })
    const forward = seen.layout === layout && torch > seen.torch
    setBurnt(forward ? Array.from({ length: torch - seen.torch }, (_, i) => seen.torch + i) : [])
  }
  return burnt
}

/**
 * The current act's track in one straight line, in play order (the mat's 3-row snake
 * unrolled). Event spaces carry an icon (goblin, enemy diamond, skull), the torch marker
 * sits on the current space, and small numbers mark the start spaces for 2, 3 and 4
 * heroes. It fills the width; where 21 spaces don't fit (a phone) it scrolls sideways.
 * Read-only: the torch is moved by the buttons in `TorchPanel`.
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
  const burnt = useJustBurnt(layout, torch)

  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <ol
        aria-label={m.torch_track_label({ act: localized(layout.name) })}
        // Scrolls sideways on a phone, so it must be reachable with the keyboard.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        className="grid gap-1 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-md px-2 pt-3 pb-3"
        style={{
          gridTemplateColumns: `repeat(${layout.spaces.length}, minmax(2.125rem, 1fr))`,
        }}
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
                state === 'passed' && burnt.includes(space.index) && 'animate-char',
                state === 'unused' &&
                  'bg-stone-950/60 [background-image:repeating-linear-gradient(135deg,transparent_0_5px,rgb(0_0_0/0.35)_5px_8px)] opacity-35',
              )}
            >
              <span className="sr-only">{spaceLabel(space, state, heroCount)}</span>
              <span aria-hidden className="contents">
                {state === 'here' ? (
                  <>
                    <span className="pointer-events-none absolute inset-0 animate-ring rounded-[9px_7px_10px_6px] border-2 border-torch-300" />
                    <span className="flex size-[62%] animate-hop items-center justify-center">
                      <TorchIcon className="size-full! origin-bottom animate-flame" />
                    </span>
                  </>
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
