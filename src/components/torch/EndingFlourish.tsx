import { Trophy } from 'lucide-react'
import type { CSSProperties } from 'react'

import { SkullIcon } from '@/components/icons/icons'
import type { DefeatCause } from '@/game'

const SPARKS = Array.from({ length: 10 }, (_, i) => i * 36 + 8)

/** Each spark flies out at its own angle (read by the `tk-spark` keyframes). */
function sparkStyle(angle: number): CSSProperties & { '--tk-angle': string } {
  return { '--tk-angle': `${angle}deg` }
}

/** The flame part of the torch, so it can gutter out on its own (shapes as `TorchIcon`). */
const FLAME: CSSProperties = { transformBox: 'fill-box', transformOrigin: '50% 100%' }

/**
 * The victory card's icon: a trophy rising in slowly turning golden rays, with a burst of
 * sparks. Decorative; the card's title says what happened.
 */
export function VictoryFlourish() {
  return (
    <div aria-hidden className="relative grid size-24 place-items-center">
      <span className="pointer-events-none absolute top-1/2 left-1/2 -z-0 -mt-28 -ml-28 size-56 animate-rays rounded-full [background:repeating-conic-gradient(rgb(242_149_46/0.22)_0deg_8deg,transparent_8deg_22deg)] [mask:radial-gradient(circle,#000_0%,transparent_65%)]" />
      {SPARKS.map((angle) => (
        <span
          key={angle}
          className="pointer-events-none absolute top-1/2 left-1/2 -m-1 size-2 animate-spark rounded-full bg-torch-300 shadow-[0_0_8px_var(--torch-500)]"
          style={sparkStyle(angle)}
        />
      ))}
      <Trophy className="relative animate-trophy text-torch-600 drop-shadow-[0_0_12px_rgb(242_149_46/0.7)]" />
    </div>
  )
}

/**
 * The defeat card's icon. When the torch burnt out, the flame sputters and dies and smoke
 * rises; otherwise (goblins, exhausted heroes) a skull with the same smoke.
 */
export function DefeatFlourish({ cause }: { cause: DefeatCause | null }) {
  return (
    <div aria-hidden className="relative grid size-20 place-items-center">
      {[0, 0.7, 1.4].map((delay) => (
        <span
          key={delay}
          className="pointer-events-none absolute top-1 left-1/2 -ml-2.5 size-5 animate-smoke rounded-full bg-[radial-gradient(circle,rgb(117_105_92/0.7),transparent_70%)] opacity-0"
          style={{ animationDelay: `${1.4 + delay}s` }}
        />
      ))}
      {cause === 'torch' || cause === null ? (
        <svg viewBox="0 0 32 32" className="size-16">
          <path d="M13.5 17h5l-1.4 12h-2.2L13.5 17Z" fill="var(--wood-500)" />
          <path d="M11.5 14h9l-1 3.5h-7l-1-3.5Z" fill="var(--iron-500)" />
          <g className="animate-gutter" style={FLAME}>
            <path
              d="M16 2.5c1.3 3 5.5 5 5.5 8.7A4 4 0 0 1 17.6 15h-3.2a4 4 0 0 1-3.9-3.8c0-2.4 1.8-3.4 2.4-5.4.8 1.2 1.5 1.8 2.1 1.8.5-1.4.5-3.2 1-5.1Z"
              fill="var(--torch-500)"
            />
            <path
              d="M16 8.5c.9 1.6 2.6 2.6 2.6 4.1A2 2 0 0 1 16.6 15h-1.2a2 2 0 0 1-2-2.2c0-1.4 1.6-2.4 2.6-4.3Z"
              fill="var(--torch-300)"
            />
          </g>
        </svg>
      ) : (
        <SkullIcon className="animate-trophy" />
      )}
    </div>
  )
}
