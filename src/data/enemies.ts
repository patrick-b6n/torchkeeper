import { effect, guess, verified } from './names'
import type { Boss, CounterAttack, Goblin, Minion } from './types'

/** Every goblin has this much Health. */
export const GOBLIN_HEALTH = 1

/** Boss health tracks run from 0 to this; each hero's marker starts on it. */
export const BOSS_HEALTH_MAX = 8

const minion = (
  id: string,
  name: Minion['name'],
  health: number,
  defense: number,
  speed: number,
  enemyAction: Minion['enemyAction'],
): Minion => ({ id, set: 'base', name, health, defense, speed, enemyAction })

/** All 8 base-game minions. Their Health does not scale with the number of heroes. */
export const MINIONS: readonly Minion[] = [
  minion(
    'dire-serpent',
    guess('Dire Serpent', 'Schreckensschlange'),
    6,
    5,
    3,
    effect(
      'Move 3; heroes in its room −3 Health.',
      'Bewegt sich 3; Helden in ihrem Raum −3 Leben.',
    ),
  ),
  minion(
    'dungeon-crawler',
    guess('Dungeon Crawler', 'Kerkerkriecher'),
    7,
    5,
    2,
    effect(
      'Move 2; heroes within 1 −2 Health and −2 Focus.',
      'Bewegt sich 2; Helden bis 1 Feld entfernt −2 Leben und −2 Fokus.',
    ),
  ),
  minion(
    'minotaur',
    guess('Minotaur', 'Minotaurus'),
    6,
    4,
    5,
    effect(
      'Move 5; heroes in its room −3 Health.',
      'Bewegt sich 5; Helden in seinem Raum −3 Leben.',
    ),
  ),
  minion(
    'ogre',
    guess('Ogre', 'Oger'),
    6,
    5,
    4,
    effect(
      'Move 4; heroes in its room −2 Health.',
      'Bewegt sich 4; Helden in seinem Raum −2 Leben.',
    ),
  ),
  minion(
    'ooze',
    guess('Ooze', 'Schleim'),
    8,
    4,
    2,
    effect(
      'Move 2; heroes within 1 −1 Health and discard 1 loot.',
      'Bewegt sich 2; Helden bis 1 Feld entfernt −1 Leben und 1 Beute abwerfen.',
    ),
  ),
  minion(
    'skeleton',
    guess('Skeleton', 'Skelett'),
    8,
    4,
    3,
    effect(
      'Move 3; heroes in its room −2 Health and −3 Focus.',
      'Bewegt sich 3; Helden in seinem Raum −2 Leben und −3 Fokus.',
    ),
  ),
  minion(
    'troglodyte',
    guess('Troglodyte', 'Troglodyt'),
    7,
    5,
    1,
    effect(
      'Move 1; heroes within 1 −2 Health and −2 Focus.',
      'Bewegt sich 1; Helden bis 1 Feld entfernt −2 Leben und −2 Fokus.',
    ),
  ),
  minion(
    'troll',
    guess('Troll', 'Troll'),
    7,
    4,
    4,
    effect(
      'Move 4; heroes in its room −1 Health; add a goblin.',
      'Bewegt sich 4; Helden in seinem Raum −1 Leben; ein Goblin kommt hinzu.',
    ),
  ),
]

/** The 4 goblins, one per numbered goblin space. Each has 1 Health. */
export const GOBLINS: readonly Goblin[] = [
  {
    id: 'boomy',
    set: 'base',
    slot: 1,
    name: guess('Boomy', 'Wummsi'),
    defense: 4,
    behaviour: effect(
      'Within 2 of a hero: 2 damage to heroes within 2. Otherwise move 1.',
      'Bis 2 Felder von einem Helden: 2 Schaden an Helden bis 2 Felder entfernt. Sonst 1 bewegen.',
    ),
  },
  {
    id: 'pokey',
    set: 'base',
    slot: 2,
    name: guess('Pokey', 'Piksi'),
    defense: 6,
    behaviour: effect(
      'Within 1 of a hero: damage equal to the number of goblins. Otherwise move 3.',
      'Bis 1 Feld von einem Helden: Schaden in Höhe der Goblin-Anzahl. Sonst 3 bewegen.',
    ),
  },
  {
    id: 'shooty',
    set: 'base',
    slot: 3,
    name: guess('Shooty', 'Schießi'),
    defense: 5,
    behaviour: effect(
      'Move 2, then 1 damage to heroes within 2.',
      '2 bewegen, dann 1 Schaden an Helden bis 2 Felder entfernt.',
    ),
  },
  {
    id: 'stabby',
    set: 'base',
    slot: 4,
    name: guess('Stabby', 'Stechi'),
    defense: 4,
    behaviour: effect(
      'Sharing a room with a hero: damage equal to the number of goblins + 1. Otherwise move up to 4.',
      'Im Raum eines Helden: Schaden in Höhe der Goblin-Anzahl + 1. Sonst bis zu 4 bewegen.',
    ),
  },
]

const attack = (modifier: number): CounterAttack => ({ kind: 'attack', modifier })
const focus = (modifier: number): CounterAttack => ({ kind: 'focus', modifier })

/** All 6 base-game bosses (the Dragon checked against its German card). */
export const BOSSES: readonly Boss[] = [
  {
    id: 'dragon',
    set: 'base',
    name: verified('Dragon', 'Der Drache'),
    speed: 3,
    defense: 8,
    altars: [3],
    counterAttack: { melee: attack(4), missile: attack(3), spell: focus(-2) },
    enemyAction: {
      name: verified('Inferno', 'Flammeninferno'),
      effect: effect(
        'Move 3; heroes within 4 −2 Health.',
        'Bewegt sich 3; Helden bis 4 Felder entfernt −2 Leben.',
      ),
    },
    torchDie: {
      name: verified('Scorch', 'Feuer speien'),
      effect: effect('Heroes within 1 −2 Health.', 'Helden bis 1 Feld entfernt −2 Leben.'),
    },
  },
  {
    id: 'goblin-king',
    set: 'base',
    name: guess('Goblin King', 'Der Goblinkönig'),
    speed: 1,
    defense: 6,
    altars: [2],
    counterAttack: { melee: attack(4), missile: attack(2), spell: attack(1) },
    enemyAction: {
      name: guess("Get Over 'ere", 'Komm her!'),
      effect: effect(
        'Add a goblin at the Entrance; the boss heals 2.',
        'Ein Goblin kommt am Eingang hinzu; der Boss heilt 2.',
      ),
    },
    torchDie: {
      name: guess("Give 'em the Stick", 'Gebt ihnen Saures'),
      effect: effect(
        'For each goblin: heroes within 2 of it −1 Health.',
        'Für jeden Goblin: Helden bis 2 Felder von ihm entfernt −1 Leben.',
      ),
    },
  },
  {
    id: 'gorgon',
    set: 'base',
    name: guess('Gorgon', 'Die Gorgone'),
    speed: 2,
    defense: 6,
    altars: [4],
    counterAttack: { melee: attack(4), missile: attack(3), spell: attack(2) },
    enemyAction: {
      name: guess('Choke Hold', 'Würgegriff'),
      effect: effect(
        'Move 2; heroes within 3 −2 Health.',
        'Bewegt sich 2; Helden bis 3 Felder entfernt −2 Leben.',
      ),
    },
    torchDie: {
      name: guess('Stone Gaze', 'Versteinernder Blick'),
      effect: effect(
        'Heroes within 3 −3 Focus; the boss heals 1.',
        'Helden bis 3 Felder entfernt −3 Fokus; der Boss heilt 1.',
      ),
    },
  },
  {
    id: 'hydra',
    set: 'base',
    name: guess('Hydra', 'Die Hydra'),
    speed: 2,
    defense: 6,
    altars: [2, 4, 6],
    counterAttack: { melee: attack(4), missile: attack(2), spell: attack(1) },
    enemyAction: {
      name: guess('Bite', 'Biss'),
      effect: effect(
        'Move 2; heroes within 1 −2 Health.',
        'Bewegt sich 2; Helden bis 1 Feld entfernt −2 Leben.',
      ),
    },
    torchDie: {
      name: guess('Regrowth', 'Nachwachsen'),
      effect: effect('The boss heals 2.', 'Der Boss heilt 2.'),
    },
  },
  {
    id: 'pharaoh',
    set: 'base',
    name: guess('Pharaoh', 'Der Pharao'),
    speed: 2,
    defense: 7,
    altars: [2, 4],
    counterAttack: { melee: attack(3), missile: attack(2), spell: focus(-2) },
    enemyAction: {
      name: guess('Plague', 'Seuche'),
      effect: effect(
        'Move 2; heroes within 2 −2 Health.',
        'Bewegt sich 2; Helden bis 2 Felder entfernt −2 Leben.',
      ),
    },
    torchDie: {
      name: guess('Sacrifice', 'Opfer'),
      effect: effect(
        'Heroes within 3 lose 3 Focus or discard a Spell.',
        'Helden bis 3 Felder entfernt verlieren 3 Fokus oder werfen einen Zauber ab.',
      ),
    },
  },
  {
    id: 'seer',
    set: 'base',
    name: guess('Seer', 'Der Seher'),
    speed: 3,
    defense: 6,
    altars: [1, 4],
    counterAttack: { melee: attack(3), missile: attack(4), spell: focus(-3) },
    enemyAction: {
      name: guess('Mind Blade', 'Geistklinge'),
      effect: effect(
        'Move 3; heroes within 1 −2 Health and −1 Focus.',
        'Bewegt sich 3; Helden bis 1 Feld entfernt −2 Leben und −1 Fokus.',
      ),
    },
    torchDie: {
      name: guess('Cosmic Shift', 'Kosmische Verschiebung'),
      effect: effect(
        'The boss returns to the Boss Mat and heals 2.',
        'Der Boss kehrt auf die Boss-Tafel zurück und heilt 2.',
      ),
    },
  },
]

export function minionById(id: string): Minion | undefined {
  return MINIONS.find((m) => m.id === id)
}

export function goblinBySlot(slot: Goblin['slot']): Goblin {
  const goblin = GOBLINS.find((g) => g.slot === slot)
  if (!goblin) throw new Error(`No goblin in slot ${slot}`)
  return goblin
}

export function goblinById(id: string): Goblin | undefined {
  return GOBLINS.find((g) => g.id === id)
}

export function bossById(id: string): Boss | undefined {
  return BOSSES.find((b) => b.id === id)
}
