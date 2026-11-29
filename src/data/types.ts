import type { Localized } from '@/i18n/localized'

/**
 * A card or game-term name in every UI language.
 *
 * `deVerified` is true only for German names read off the owner's own German copy.
 * Every other German name is a best guess; they are all listed in
 * docs/german-names-checklist.md so the owner can correct them.
 */
export type GameName = Localized & { readonly deVerified: boolean }

/** A one-line rules summary in our own words (never the card wording). */
export type Effect = Localized

/** Which box a piece of content comes from. Only the base game ships in v1. */
export type GameSet = 'base' | 'stories'

export type HeroCount = 2 | 3 | 4

export type DieKind = 'str' | 'agi' | 'int'

/** Number of STR / AGI / INT dice a hero rolls. */
export type DicePool = Readonly<Record<DieKind, number>>

/** A skill check: roll the dice of `die` ('any' = the hero's best pool) and reach `target`. */
export interface Check {
  readonly die: DieKind | 'any'
  readonly target: number
}

export type AttackType = 'melee' | 'missile'

interface Entity {
  /** Stable id, safe to save in a game and to use in art slot names. Never change it. */
  readonly id: string
  readonly set: GameSet
  readonly name: GameName
}

// Heroes --------------------------------------------------------------------------------

export interface HeroStats {
  readonly health: number
  readonly focus: number
  readonly speed: number
  readonly defense: number
  readonly dice: DicePool
}

/** The hero's special ability, printed in the middle of the mat. */
export interface HeroAbility {
  readonly name: GameName
  /** Usable without spending the hero's action. */
  readonly free: boolean
  readonly check?: Check
  readonly focusCost?: number
  readonly effect: Effect
}

/** One of the two entries printed at the bottom of the mat: a weapon or a free action. */
export interface HeroMatEntry {
  readonly name: GameName
  readonly kind: 'weapon' | 'action'
  readonly free: boolean
  readonly focusCost?: number
  readonly attack?: {
    readonly die: DieKind
    readonly type: AttackType
    readonly modifier: number
  }
  readonly effect: Effect
}

export interface Hero extends Entity {
  /** Race and class, e.g. "Human Paladin". */
  readonly title: GameName
  readonly stats: HeroStats
  readonly ability: HeroAbility
  readonly matEntries: readonly [HeroMatEntry, HeroMatEntry]
}

/** What a player types in to play a hero that is not in the data (e.g. from a promo). */
export interface CustomHeroInput {
  readonly name: string
  readonly maxHealth: number
  readonly maxFocus: number
  readonly speed?: number
  readonly defense?: number
  readonly dice?: Partial<DicePool>
}

// Loot ----------------------------------------------------------------------------------

export type ItemType = 'hand' | 'garb' | 'trinket'

export type LegendarySetId = 'bear' | 'lion' | 'panther' | 'phoenix'

export interface LegendarySet {
  readonly id: LegendarySetId
  readonly name: GameName
  /** Set bonus by number of pieces equipped. */
  readonly bonus: Readonly<Record<2 | 3 | 4, Effect>>
}

export interface Loot extends Entity {
  readonly type: ItemType
  readonly rarity: 'standard' | 'legendary'
  /** Only on legendary loot. */
  readonly legendarySet?: LegendarySetId
  readonly effect: Effect
}

// Spells --------------------------------------------------------------------------------

export interface Spell extends Entity {
  readonly check: Check
  readonly focusCost: number
  readonly effect: Effect
}

// Enemies -------------------------------------------------------------------------------

/** Minions keep their printed Health for every player count. */
export interface Minion extends Entity {
  readonly health: number
  readonly defense: number
  readonly speed: number
  readonly enemyAction: Effect
}

export type GoblinSlot = 1 | 2 | 3 | 4

export interface Goblin extends Entity {
  /** The numbered goblin space (and colour) this goblin uses. */
  readonly slot: GoblinSlot
  readonly defense: number
  readonly behaviour: Effect
}

/** What a hero suffers when a boss strikes back: an attack bonus, or lost Focus. */
export type CounterAttack =
  | { readonly kind: 'attack'; readonly modifier: number }
  | { readonly kind: 'focus'; readonly modifier: number }

export interface BossAbility {
  readonly name: GameName
  readonly effect: Effect
}

export interface Boss extends Entity {
  readonly speed: number
  readonly defense: number
  /** Positions on the 0–8 health track that carry an altar. */
  readonly altars: readonly number[]
  readonly counterAttack: Readonly<Record<AttackType | 'spell', CounterAttack>>
  /** Triggered by an Enemy Action space. */
  readonly enemyAction: BossAbility
  /** Triggered by the boss's torch-die result. */
  readonly torchDie: BossAbility
}

// Torch track ---------------------------------------------------------------------------

/** blank, goblin = Goblin Encounter, enemy = Enemy Action, skull = the end of the track. */
export type TorchSpaceType = 'blank' | 'goblin' | 'enemy' | 'skull'

export type Act = 1 | 2

export interface TorchSpace {
  /** Position in play order, 0 = the top-left space. */
  readonly index: number
  readonly type: TorchSpaceType
  /** Row on the mat (0-based) and column within it, counted left to right. */
  readonly row: number
  readonly column: number
  /** Hero counts that put the torch here at the start. */
  readonly startFor: readonly HeroCount[]
}

export interface TorchLayout {
  readonly act: Act
  readonly name: GameName
  /** The torch moves along the spaces in this order. */
  readonly spaces: readonly TorchSpace[]
  /** Spaces per row of the mat. Rows snake: even rows run left→right, odd rows right→left. */
  readonly rowLengths: readonly number[]
}
