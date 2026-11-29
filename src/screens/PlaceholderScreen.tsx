import type { ReactNode } from 'react'

import { m } from '@/paraglide/messages'

import { SCREEN_LABELS, type Screen } from './screens'

/** Stand-in content until the real screen lands in its own issue. */
export function PlaceholderScreen({ screen, children }: { screen: Screen; children?: ReactNode }) {
  return (
    <section aria-labelledby="screen-title" className="flex flex-1 flex-col gap-4 p-4">
      <h2 id="screen-title" className="text-xl font-semibold">
        {SCREEN_LABELS[screen]()}
      </h2>
      {children}
      <p className="text-muted-foreground">{m.placeholder_coming_soon()}</p>
    </section>
  )
}
