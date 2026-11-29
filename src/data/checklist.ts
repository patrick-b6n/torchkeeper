import { BOSSES, GOBLINS, MINIONS } from './enemies'
import { HEROES } from './heroes'
import { LEGENDARY_SETS, LOOT } from './loot'
import { SPELLS } from './spells'
import { TORCH_LAYOUTS } from './torch'
import type { GameName } from './types'

export interface NameEntry {
  /** Dotted path to the name, e.g. `heroes.sir-lanon.ability.name`. */
  readonly id: string
  readonly name: GameName
}

const ROOTS = {
  heroes: HEROES,
  loot: LOOT,
  legendarySets: LEGENDARY_SETS,
  spells: SPELLS,
  minions: MINIONS,
  goblins: GOBLINS,
  bosses: BOSSES,
  torch: Object.values(TORCH_LAYOUTS).map((layout) => ({ id: `act-${layout.act}`, ...layout })),
}

function isGameName(value: object): value is GameName {
  return 'deVerified' in value && 'en' in value && 'de' in value
}

/** Every name in the game data, found by walking it. Shared names are listed once. */
export function allNames(): NameEntry[] {
  const entries: NameEntry[] = []
  const seen = new Set<GameName>()
  const walk = (value: unknown, path: string) => {
    if (typeof value !== 'object' || value === null) return
    if (isGameName(value)) {
      if (!seen.has(value)) entries.push({ id: path, name: value })
      seen.add(value)
      return
    }
    if (Array.isArray(value)) {
      value.forEach((item: unknown, i) => {
        const key =
          typeof item === 'object' && item !== null && 'id' in item ? String(item.id) : String(i)
        walk(item, `${path}.${key}`)
      })
      return
    }
    for (const [key, child] of Object.entries(value)) walk(child, `${path}.${key}`)
  }
  for (const [root, value] of Object.entries(ROOTS)) walk(value, root)
  return entries
}

const row = ({ id, name }: NameEntry, box: string) =>
  `| \`${id}\` | ${name.en} | ${name.de} | ${box} |`

/** docs/german-names-checklist.md, generated from the data (see checklist.test.ts). */
export function germanNamesChecklist(): string {
  const names = allNames()
  const guesses = names.filter((entry) => !entry.name.deVerified)
  const confirmed = names.filter((entry) => entry.name.deVerified)
  const header = ['| id | English | German | ✓ |', '|---|---|---|---|']
  return [
    '# German names checklist',
    '',
    '<!-- Generated from src/data by `pnpm data:checklist`. Edit the data, not this file. -->',
    '',
    'Every German card name in the game data. Tick a guess once it matches the German edition,',
    'or send the correct name. Corrections go into `src/data/` with `verified(...)`.',
    '',
    `## Best guesses (${guesses.length})`,
    '',
    ...header,
    ...guesses.map((entry) => row(entry, '☐')),
    '',
    `## Confirmed from the owner's German cards (${confirmed.length})`,
    '',
    ...header,
    ...confirmed.map((entry) => row(entry, '☑')),
    '',
  ].join('\n')
}
