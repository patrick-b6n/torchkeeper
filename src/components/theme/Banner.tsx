import type { ComponentProps } from 'react'

import { cn } from '@/lib/utils'

export type BannerTone =
  | 'red'
  | 'ochre'
  | 'purple'
  | 'green'
  | 'blue'
  | 'stone'
  | 'goblin-1'
  | 'goblin-2'
  | 'goblin-3'
  | 'goblin-4'

const TONE_CLASS: Record<BannerTone, string> = {
  red: 'bg-banner-red',
  ochre: 'bg-banner-ochre',
  purple: 'bg-hero-purple',
  green: 'bg-hero-green',
  blue: 'bg-hero-blue',
  stone: 'bg-stone-700',
  // Goblin spots on the mat, darker so the white caps stay readable.
  'goblin-1': 'bg-goblin-1-dark',
  'goblin-2': 'bg-goblin-2-dark',
  'goblin-3': 'bg-goblin-3-dark',
  'goblin-4': 'bg-goblin-4-dark',
}

/**
 * A ribbon banner with notched ends and bold white condensed caps.
 * Renders a heading element when `as` is given, a span otherwise.
 */
export function Banner({
  tone = 'red',
  as: Tag = 'span',
  className,
  ...props
}: Omit<ComponentProps<'span'>, 'ref'> & { tone?: BannerTone; as?: 'span' | 'h2' | 'h3' | 'p' }) {
  return (
    <Tag
      className={cn(
        'inline-flex min-h-8 items-center px-5 py-0.5 tk-banner-text text-lg leading-tight drop-shadow-[0_3px_2px_rgb(0_0_0/0.5)] [clip-path:polygon(0_0,100%_0,calc(100%-10px)_50%,100%_100%,0_100%,10px_50%)]',
        TONE_CLASS[tone],
        className,
      )}
      {...props}
    />
  )
}
