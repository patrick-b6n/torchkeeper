import { useState } from 'react'

import type { HeroCount } from '@/data'
import type { Game } from '@/game'
import { cn } from '@/lib/utils'
import { m } from '@/paraglide/messages'

import { HeroPanel } from './HeroPanel'
import { describeHeroChanges } from './heroView'

/**
 * Phone portrait: one column, heroes stacked. From 640px two columns; on a landscape
 * tablet (1024px) every hero sits side by side, so they all fit next to the torch and
 * the enemies.
 */
const COLUMNS: Record<HeroCount, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-2 lg:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
}

/**
 * Says what just changed (also after Undo), e.g. "Sir Lanon: Health 7 of 8.", in one
 * polite live region. Nothing is said when a game is loaded or a new one starts.
 */
function useHeroAnnouncement(game: Game): string {
  const [seen, setSeen] = useState({ id: game.id, heroes: game.heroes })
  const [message, setMessage] = useState('')
  if (seen.heroes !== game.heroes || seen.id !== game.id) {
    // Adjusting state while rendering, React's pattern for reacting to a changed prop.
    setSeen({ id: game.id, heroes: game.heroes })
    const text = seen.id === game.id ? describeHeroChanges(seen.heroes, game.heroes) : ''
    if (text || seen.id !== game.id) setMessage(text)
  }
  return message
}

/** Every hero's panel, in seat order. */
export function HeroArea({ game }: { game: Game }) {
  const message = useHeroAnnouncement(game)

  return (
    <section aria-label={m.hero_area_label()}>
      <ul className={cn('grid gap-x-3 gap-y-6', COLUMNS[game.heroCount])}>
        {game.heroes.map((hero) => (
          <li key={hero.seat} className="min-w-0">
            <HeroPanel hero={hero} />
          </li>
        ))}
      </ul>
      <output aria-live="polite" aria-atomic="true" className="sr-only">
        {message}
      </output>
    </section>
  )
}
