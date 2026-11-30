import type { ReactNode, SVGProps } from 'react'

import { cn } from '@/lib/utils'

/*
 * Torchkeeper's own icon set: flat, bold shapes with a dark outline, drawn for this app.
 * None of them is traced from the game's components.
 *
 * Every icon is decorative (aria-hidden) unless it gets a `title`; then it is an image
 * with that accessible name.
 */

export type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  /** Accessible name. Without it the icon is hidden from assistive tech. */
  title?: string
}

const OUTLINE = '#1a120b'

function SvgIcon({ title, className, children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      stroke={OUTLINE}
      strokeWidth={2}
      strokeLinejoin="round"
      strokeLinecap="round"
      className={cn('size-6 shrink-0', className)}
      role={title ? 'img' : undefined}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      focusable="false"
      {...props}
    >
      {title && <title>{title}</title>}
      {children}
    </svg>
  )
}

export function HeartIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        d="M16 28C7 21.5 3.5 16 3.5 11a6.5 6.5 0 0 1 12.5-2.6A6.5 6.5 0 0 1 28.5 11c0 5-3.5 10.5-12.5 17Z"
        fill="var(--health)"
      />
      <path d="M8 10.5a3 3 0 0 1 3-3" stroke="#ffd0c8" strokeWidth={2.2} />
    </SvgIcon>
  )
}

export function FocusIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M19 2.5 6.5 18H14l-3 11.5L25.5 13H18l3-10.5Z" fill="var(--focus)" />
      <path d="m17.5 6-4 6.5" stroke="#d6f5c9" strokeWidth={1.6} />
    </SvgIcon>
  )
}

export function SpeedIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M2.5 13h5M3.5 18h4M2.5 23h5" stroke="var(--parchment-300)" strokeWidth={2.2} />
      <path d="M11 4h10v12.5l6.2 2.8a3 3 0 0 1 1.8 2.7V27H10v-5.2l1-1.8V4Z" fill="#a86d3a" />
      <path d="M11 9h10" />
      <path d="M10 23.5h19" />
      <path d="m21 18 2.5-1.3M22.8 19.6l2.4-1.2" strokeWidth={1.6} />
    </SvgIcon>
  )
}

export function DefenseIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M16 3 27 7v8.5c0 6.5-4.5 11-11 13.5C9.5 26.5 5 22 5 15.5V7l11-4Z" fill="#8494ab" />
      <path d="M16 7.5 23 10v5.5c0 4.2-2.8 7.3-7 9.2V7.5Z" fill="#b5c2d3" stroke="none" />
      <path d="M16 3v26" strokeWidth={1.6} />
    </SvgIcon>
  )
}

export function TorchIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M13.5 17h5l-1.4 12h-2.2L13.5 17Z" fill="var(--wood-500)" />
      <path d="M11.5 14h9l-1 3.5h-7l-1-3.5Z" fill="var(--iron-500)" />
      <path
        d="M16 2.5c1.3 3 5.5 5 5.5 8.7A4 4 0 0 1 17.6 15h-3.2a4 4 0 0 1-3.9-3.8c0-2.4 1.8-3.4 2.4-5.4.8 1.2 1.5 1.8 2.1 1.8.5-1.4.5-3.2 1-5.1Z"
        fill="var(--torch-500)"
      />
      <path
        d="M16 8.5c.9 1.6 2.6 2.6 2.6 4.1A2 2 0 0 1 16.6 15h-1.2a2 2 0 0 1-2-2.2c0-1.4 1.6-2.4 2.6-4.3Z"
        fill="var(--torch-300)"
        stroke="none"
      />
    </SvgIcon>
  )
}

export function SkullIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        d="M16 3.5C9.2 3.5 5 8.3 5 14.2c0 3.7 1.6 6.1 4 7.3V27h14v-5.5c2.4-1.2 4-3.6 4-7.3 0-5.9-4.2-10.7-11-10.7Z"
        fill="#f4ecdc"
      />
      <path
        d="M8.5 14.5c0-2 1.5-3 3.3-3 1.9 0 2.7 1.4 2.7 2.8 0 1.6-1.2 2.7-3 2.7-1.8 0-3-1-3-2.5Z"
        fill={OUTLINE}
      />
      <path
        d="M23.5 14.5c0-2-1.5-3-3.3-3-1.9 0-2.7 1.4-2.7 2.8 0 1.6 1.2 2.7 3 2.7 1.8 0 3-1 3-2.5Z"
        fill={OUTLINE}
      />
      <path d="m16 18-1.5 2.5h3L16 18Z" fill={OUTLINE} strokeWidth={1} />
      <path d="M12.5 23.5V27M16 23.5V27M19.5 23.5V27" strokeWidth={1.6} />
    </SvgIcon>
  )
}

export function GoblinIcon({ color = '#6fae3a', ...props }: IconProps & { color?: string }) {
  return (
    <SvgIcon {...props}>
      <path d="M9.5 13 1.5 8.5l3 8.5 5.5.5" fill={color} />
      <path d="M22.5 13 30.5 8.5l-3 8.5-5.5.5" fill={color} />
      <path
        d="M16 5.5c-5 0-7.5 4-7.5 9.5 0 6.5 3.5 11.5 7.5 11.5s7.5-5 7.5-11.5c0-5.5-2.5-9.5-7.5-9.5Z"
        fill={color}
      />
      <path d="m10.5 13.5 4 1.8-.6 1.7-3.1-.8-.3-2.7Z" fill="#ffe14d" strokeWidth={1.4} />
      <path d="m21.5 13.5-4 1.8.6 1.7 3.1-.8.3-2.7Z" fill="#ffe14d" strokeWidth={1.4} />
      <path d="M12 21.5c2.6 1.4 5.4 1.4 8 0" />
      <path d="m13.5 22.2.6 1.8.9-1.6M18.5 22.2l-.6 1.8-.9-1.6" fill="#ffffff" strokeWidth={1} />
    </SvgIcon>
  )
}

/** Enemy Action: a red diamond with glowing eyes. */
export function EnemyActionIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M16 1.5 30.5 16 16 30.5 1.5 16 16 1.5Z" fill="var(--health)" strokeWidth={2.2} />
      <path d="M16 6 26 16 16 26 6 16 16 6Z" fill="#2a0d0a" stroke="none" />
      <path d="m10.5 14 4.5 2-1 1.8c-1.8 0-3-1.2-3.5-3.8Z" fill="#ffb02e" stroke="none" />
      <path d="m21.5 14-4.5 2 1 1.8c1.8 0 3-1.2 3.5-3.8Z" fill="#ffb02e" stroke="none" />
    </SvgIcon>
  )
}

export function KeyIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        d="M9.5 9.5a6.5 6.5 0 1 0 5.9 9.2H20l1.7-1.7 1.7 1.7 1.7-1.7 1.7 1.7 2.7-2.7-2.5-2.5H15.4a6.5 6.5 0 0 0-5.9-4Z"
        fill="#e7b43c"
      />
      <circle cx={8.5} cy={16} r={2.3} fill="var(--stone-900)" />
    </SvgIcon>
  )
}

export function AltarIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M9 17h14l2 11H7l2-11Z" fill="#8c8273" />
      <path d="M5 14h22v3.5H5V14Z" fill="#b1a796" />
      <path d="M11 21.5h10" strokeWidth={1.6} />
      <path d="M16 3.5 20 9l-4 4.5L12 9l4-5.5Z" fill="var(--int)" />
      <path d="M16 3.5V13.5M12 9h8" stroke="#d8c2f5" strokeWidth={1} />
    </SvgIcon>
  )
}

export type DieKind = 'str' | 'agi' | 'int'

const DIE_COLORS: Record<DieKind, { top: string; left: string; right: string }> = {
  str: { top: '#f0736b', left: 'var(--str)', right: '#8f1f19' },
  agi: { top: '#7fd477', left: 'var(--agi)', right: '#215f20' },
  int: { top: '#b48cea', left: 'var(--int)', right: '#4f2a86' },
}

/** A die cube. Besides its colour, each kind has its own mark on the top face. */
export function DieIcon({ kind, ...props }: IconProps & { kind: DieKind }) {
  const c = DIE_COLORS[kind]
  return (
    <SvgIcon {...props}>
      <path d="M16 3 28 9.5 16 16 4 9.5 16 3Z" fill={c.top} />
      <path d="M4 9.5 16 16v13L4 22.5v-13Z" fill={c.left} />
      <path d="M28 9.5 16 16v13l12-6.5v-13Z" fill={c.right} />
      {kind === 'str' && <path d="m12.5 10.8 3.5-4.3 3.5 4.3" strokeWidth={2.2} />}
      {kind === 'agi' && <path d="M11.5 9.5c2.5-2.6 6.5-2.6 9 0" strokeWidth={2.2} />}
      {kind === 'int' && <path d="M16 6.2v6.6M12.7 9.5h6.6" strokeWidth={2.2} />}
    </SvgIcon>
  )
}

/** Equipment slot: hand (weapons and other held items). */
export function HandSlotIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path
        d="M9 15V7.5a1.8 1.8 0 0 1 3.6 0V14V5.5a1.8 1.8 0 0 1 3.6 0V14V6.5a1.8 1.8 0 0 1 3.6 0V15V9.5a1.8 1.8 0 0 1 3.6 0v9c0 5.5-3.5 9-8.2 9-3.4 0-5.6-1.8-7.4-4.6L4.3 17.6a1.9 1.9 0 0 1 3-2.3L9 17.2V15Z"
        fill="#c98d5a"
      />
      <path d="M10 25h11" strokeWidth={1.6} />
    </SvgIcon>
  )
}

/** Equipment slot: garb (armour and clothing). */
export function GarbSlotIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M12 4h8l1 2.5 6 3-2.5 6.5-2.5-1V28H10V15l-2.5 1L5 9.5l6-3L12 4Z" fill="#5f7f9e" />
      <path d="M12 4c.5 2.5 2 4 4 4s3.5-1.5 4-4" fill="#3a5470" />
      <path d="M10 19h12" strokeWidth={1.6} />
      <path d="M16 8v20" strokeWidth={1.2} />
    </SvgIcon>
  )
}

/** Equipment slot: trinket (amulets, rings and charms). */
export function TrinketSlotIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M7 3.5c0 7 4 11 9 11s9-4 9-11" stroke="#e7b43c" strokeWidth={2.2} />
      <path d="M16 13.5 22.5 20 16 29 9.5 20 16 13.5Z" fill="#2fb5a8" />
      <path d="M16 13.5v15.5M9.5 20h13" stroke="#bdf3ec" strokeWidth={1} />
    </SvgIcon>
  )
}

/** Equipment slot: spell (a spellbook with a spark). */
export function SpellSlotIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M4 14.5c4-1.5 8-1 12 1.5v12.5c-4-2.5-8-3-12-1.5V14.5Z" fill="#6b3fa0" />
      <path d="M28 14.5c-4-1.5-8-1-12 1.5v12.5c4-2.5 8-3 12-1.5V14.5Z" fill="#8250c4" />
      <path
        d="m16 2.5 1.4 4.1 4.1 1.4-4.1 1.4L16 13.5l-1.4-4.1-4.1-1.4 4.1-1.4L16 2.5Z"
        fill="var(--torch-300)"
        strokeWidth={1.6}
      />
    </SvgIcon>
  )
}

/** Equipment: a leather satchel with a buckled flap (the hero's gear). */
export function SatchelIcon(props: IconProps) {
  return (
    <SvgIcon {...props}>
      <path d="M11 9V6.5a2.5 2.5 0 0 1 2.5-2.5h5A2.5 2.5 0 0 1 21 6.5V9" strokeWidth={2.2} />
      <path
        d="M4.5 12a3 3 0 0 1 3-3h17a3 3 0 0 1 3 3v13a3 3 0 0 1-3 3h-17a3 3 0 0 1-3-3V12Z"
        fill="#9a5f33"
      />
      <path
        d="M4.5 12a3 3 0 0 1 3-3h17a3 3 0 0 1 3 3v4.5c-3.5 1.5-7.5 2-11.5 2s-8-.5-11.5-2V12Z"
        fill="#c07a43"
      />
      <path d="M13.5 16.5h5v5h-5z" fill="#e7b43c" strokeWidth={1.6} />
    </SvgIcon>
  )
}
