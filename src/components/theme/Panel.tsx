import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { ArtSlot } from './ArtSlot'
import { Banner, type BannerTone } from './Banner'

export type PanelVariant = 'parchment' | 'stone' | 'wood'

const VARIANT_CLASS: Record<PanelVariant, string> = {
  parchment: 'tk-parchment',
  stone: 'tk-stone',
  wood: 'tk-wood',
}

/** Uneven corners give panels a hand-cut, chunky look. */
const ROUGH_CORNERS = 'rounded-[16px_11px_18px_10px/12px_17px_10px_16px]'

type PanelProps = Omit<ComponentProps<'section'>, 'title'> & {
  variant?: PanelVariant
  /** Optional heading, shown as a banner across the top edge. */
  title?: ReactNode
  titleTone?: BannerTone
  /** Draw the `panel-frame` art slot (wood and iron) around the panel. */
  framed?: boolean
  /** A small control on the top edge, right side (e.g. a `SpellButton`). */
  action?: ReactNode
}

/** A themed surface. Parchment by default: dark ink on warm paper. */
export function Panel({
  variant = 'parchment',
  title,
  titleTone = 'red',
  framed = false,
  action,
  className,
  children,
  ...props
}: PanelProps) {
  const panel = (
    <section
      className={cn(
        'relative flex flex-col gap-3 p-4',
        ROUGH_CORNERS,
        VARIANT_CLASS[variant],
        title != null && 'pt-9',
        framed ? 'h-full' : className,
      )}
      {...props}
    >
      {title != null && (
        <Banner
          tone={titleTone}
          className={cn(
            'absolute -top-3 left-4',
            action ? 'max-w-[calc(100%-5.5rem)]' : 'max-w-[calc(100%-2rem)]',
          )}
        >
          {title}
        </Banner>
      )}
      {action && <div className="absolute -top-4 right-2.5 z-10">{action}</div>}
      {children}
    </section>
  )

  if (!framed) return panel

  // The frame sits behind the panel as its own layer, so the panel's surface stays on top.
  return (
    <div className={cn('relative isolate p-2.5', ROUGH_CORNERS, className)}>
      <ArtSlot
        name="panel-frame"
        className={cn('pointer-events-none absolute inset-0 -z-10', ROUGH_CORNERS)}
      />
      {panel}
    </div>
  )
}
