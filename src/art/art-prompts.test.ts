import { BOSSES, HEROES, MINIONS } from '@/data'

import doc from '../../docs/art-prompts.md?raw'

/** Every slot the app can show, in the form `<ArtSlot name>`. */
const SLOTS = [
  'background',
  'panel-frame',
  ...HEROES.map((h) => `hero-${h.id}`),
  'hero-custom',
  ...MINIONS.map((m) => `minion-${m.id}`),
  'minion-custom',
  ...BOSSES.map((b) => `boss-${b.id}`),
  'goblin-1',
  'goblin-2',
  'goblin-3',
  'goblin-4',
]

// docs/art-prompts.md (#17) must keep a prompt for every slot when data is added.
it.each(SLOTS)('docs/art-prompts.md has a prompt for %s', (slot) => {
  expect(doc).toContain(`### \`${slot}\``)
  expect(doc).toContain(`public/art/${slot}.webp`)
})

it('docs/art-prompts.md names no slot the app does not have', () => {
  const headings = [...doc.matchAll(/^### `([^`]+)`$/gm)].map((match) => match[1])
  expect(new Set(headings)).toEqual(new Set(SLOTS))
  expect(headings).toHaveLength(SLOTS.length)
})
