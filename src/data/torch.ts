import { verified } from './names'
import { HERO_COUNTS } from './rules'
import type { Act, GameName, HeroCount, TorchLayout, TorchSpace, TorchSpaceType } from './types'

const B: TorchSpaceType = 'blank'
const G: TorchSpaceType = 'goblin'
const E: TorchSpaceType = 'enemy'
const S: TorchSpaceType = 'skull'

/**
 * Builds a layout from the mat's rows as printed, each read left to right.
 * The torch snakes: row 0 left→right, row 1 right→left, row 2 left→right.
 * `starts` maps a hero count to the play-order index of its start space.
 */
function layout(
  act: Act,
  name: GameName,
  rows: readonly (readonly TorchSpaceType[])[],
  starts: Readonly<Record<HeroCount, number>>,
): TorchLayout {
  const spaces: TorchSpace[] = []
  rows.forEach((row, r) => {
    const columns = row.map((_, c) => c)
    if (r % 2 === 1) columns.reverse()
    for (const column of columns) {
      const index = spaces.length
      spaces.push({
        index,
        type: row[column] ?? B,
        row: r,
        column,
        startFor: HERO_COUNTS.filter((count) => starts[count] === index),
      })
    }
  })
  return { act, name, spaces, rowLengths: rows.map((row) => row.length) }
}

/**
 * Both torch track cards, confirmed by the owner from photos of their German copy.
 * Every row is written as printed (left to right); the middle row is played right to left.
 */
export const TORCH_LAYOUTS: Readonly<Record<Act, TorchLayout>> = {
  1: layout(
    1,
    verified('Act 1', 'Akt 1'),
    [
      [B, B, B, B, G, E, B, G],
      [E, G, B, E, G, E],
      [B, G, E, B, G, E, S],
    ],
    { 4: 0, 3: 4, 2: 7 },
  ),
  2: layout(
    2,
    verified('Act 2', 'Akt 2'),
    [
      [B, B, E, G, E, B, E, G],
      [E, B, E, G, E, B],
      [G, E, B, E, E, E, S],
    ],
    { 4: 0, 3: 4, 2: 7 },
  ),
}

/** Play-order index of the torch's start space for a hero count. */
export function torchStart(act: Act, heroCount: HeroCount): number {
  const start = TORCH_LAYOUTS[act].spaces.find((space) => space.startFor.includes(heroCount))
  if (!start) throw new Error(`Act ${act} has no start space for ${heroCount} heroes`)
  return start.index
}
