import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export type BadgeShape = 'diamond' | 'shield' | 'hexagon' | 'circle'

const SHAPE_PATH: Record<BadgeShape, string> = {
  diamond: 'M20 2 38 20 20 38 2 20Z',
  shield: 'M20 2 36 7v12c0 9.5-6.5 15.5-16 19C10.5 34.5 4 28.5 4 19V7Z',
  hexagon: 'M20 2 36 11v18l-16 9-16-9V11Z',
  circle: 'M20 2a18 18 0 1 1 0 36a18 18 0 1 1 0-36Z',
}

/**
 * A small shaped plate (diamond, shield, hexagon) holding an icon and an optional value.
 * The value is real text, so the badge never relies on colour alone.
 */
export function IconBadge({
  shape,
  color,
  children,
  value,
  label,
  className,
}: {
  shape: BadgeShape
  /** Any CSS colour, usually a theme variable such as `var(--hero-blue)`. */
  color: string
  /** The icon, normally decorative. */
  children: ReactNode
  value?: ReactNode
  /** Accessible name for the whole badge. */
  label?: string
  className?: string
}) {
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      className={cn('inline-flex items-center gap-1', className)}
    >
      <span className="relative inline-grid size-10 shrink-0 place-items-center">
        <svg viewBox="0 0 40 40" className="absolute inset-0 size-full" aria-hidden="true">
          <path d={SHAPE_PATH[shape]} fill={color} stroke="#1a120b" strokeWidth={2.5} />
          <path
            d={SHAPE_PATH[shape]}
            fill="none"
            stroke="rgb(255 255 255 / 0.35)"
            strokeWidth={1.5}
            transform="translate(20 20) scale(0.8) translate(-20 -20)"
          />
        </svg>
        <span className="relative [&_svg]:size-5">{children}</span>
      </span>
      {value != null && (
        <span aria-hidden={label ? true : undefined} className="font-banner text-2xl font-bold">
          {value}
        </span>
      )}
    </span>
  )
}
