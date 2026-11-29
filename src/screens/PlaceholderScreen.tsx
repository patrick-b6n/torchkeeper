import { SCREEN_LABELS, type Screen } from './screens'

/** Stand-in content until the real screen lands in its own issue. */
export function PlaceholderScreen({ screen }: { screen: Screen }) {
  return (
    <section aria-labelledby="screen-title" className="flex flex-1 flex-col gap-2 p-4">
      <h2 id="screen-title" className="text-xl font-semibold">
        {SCREEN_LABELS[screen]}
      </h2>
      <p className="text-muted-foreground">Coming soon.</p>
    </section>
  )
}
