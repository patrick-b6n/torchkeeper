import type { ReactNode } from 'react'

import { Panel } from '@/components/theme/Panel'
import { m } from '@/paraglide/messages'

import { SCREEN_LABELS, type Screen } from './screens'

/** Stand-in content until the real screen lands in its own issue. */
export function PlaceholderScreen({ screen, children }: { screen: Screen; children?: ReactNode }) {
  return (
    <div className="flex flex-1 flex-col p-4 pt-8">
      <Panel aria-labelledby="screen-title" className="mx-auto w-full max-w-3xl gap-4 p-6">
        <h2 id="screen-title" className="text-2xl font-bold text-ink">
          {SCREEN_LABELS[screen]()}
        </h2>
        {children}
        <p className="text-ink-muted">{m.placeholder_coming_soon()}</p>
      </Panel>
    </div>
  )
}
