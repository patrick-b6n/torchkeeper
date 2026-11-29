import { useState, type ReactNode } from 'react'

import { artUrl, hasArt, type ArtSlotName } from '@/art/art'
import { EnemyActionIcon, GoblinIcon, SkullIcon, TorchIcon } from '@/components/icons/icons'
import { cn } from '@/lib/utils'

const HERO_BANDS = ['bg-hero-purple', 'bg-hero-green', 'bg-hero-ochre', 'bg-hero-blue']
const GOBLIN_COLORS = ['var(--goblin-1)', 'var(--goblin-2)', 'var(--goblin-3)', 'var(--goblin-4)']

/** Stable pick from a list for an id, so a hero keeps its band colour. */
function pick(list: readonly string[], id: string): string {
  let h = 0
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return list[h % list.length] ?? ''
}

/** The CSS/SVG look used while no art file exists for the slot. */
function Fallback({ name }: { name: ArtSlotName }) {
  if (name === 'background') {
    return (
      <div className="size-full tk-dungeon">
        <div className="size-full animate-flicker bg-[radial-gradient(ellipse_45%_30%_at_50%_0%,rgb(255_210_122/0.18),transparent_70%)]" />
      </div>
    )
  }
  if (name === 'panel-frame') return <div className="size-full rounded-[inherit] tk-wood" />

  const [kind, ...rest] = name.split('-')
  const id = rest.join('-')
  const tile = 'grid size-full place-items-center rounded-[inherit] [&_svg]:size-1/2'

  if (kind === 'goblin') {
    const n = Number(id)
    return (
      <div className={cn(tile, 'relative bg-stone-800')}>
        <GoblinIcon color={GOBLIN_COLORS[n - 1]} />
        <span className="absolute right-1.5 bottom-0.5 tk-banner-text text-xl">{n}</span>
      </div>
    )
  }
  if (kind === 'hero') {
    return (
      <div className={cn(tile, pick(HERO_BANDS, id), 'bg-linear-to-b from-white/15 to-black/30')}>
        <TorchIcon />
      </div>
    )
  }
  if (kind === 'boss') {
    return (
      <div className={cn(tile, 'bg-radial from-health-dark to-stone-950')}>
        <EnemyActionIcon />
      </div>
    )
  }
  return (
    <div className={cn(tile, 'tk-stone')}>
      <SkullIcon />
    </div>
  )
}

type ArtSlotProps = {
  name: ArtSlotName
  className?: string
  /** Accessible description. Without it the slot is decorative. */
  alt?: string
  /** Replace the default CSS/SVG fallback. */
  fallback?: ReactNode
  /** Drawn on top of the art or the fallback. */
  children?: ReactNode
}

/**
 * An image slot for art generated later. Shows `public/art/<name>.webp` when that file
 * exists, and the CSS/SVG look otherwise (or if the file fails to load).
 */
export function ArtSlot({ name, className, alt, fallback, children }: ArtSlotProps) {
  const [failed, setFailed] = useState(false)
  const showArt = hasArt(name) && !failed

  return (
    <div
      data-art-slot={name}
      data-art={showArt ? 'image' : 'fallback'}
      className={cn('relative overflow-hidden', className)}
    >
      <div
        role={alt ? 'img' : undefined}
        aria-label={alt}
        aria-hidden={alt ? undefined : true}
        className="absolute inset-0 rounded-[inherit]"
      >
        {showArt ? (
          <img
            src={artUrl(name)}
            alt=""
            className="size-full object-cover"
            draggable={false}
            onError={() => setFailed(true)}
          />
        ) : (
          (fallback ?? <Fallback name={name} />)
        )}
      </div>
      {children && <div className="relative size-full">{children}</div>}
    </div>
  )
}
