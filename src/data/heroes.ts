import { effect, guess, verified } from './names'
import type { CustomHeroInput, Hero, HeroMatEntry } from './types'

// Mat entries shared by several heroes.
const dagger: HeroMatEntry = {
  name: guess('Dagger', 'Dolch'),
  kind: 'weapon',
  free: false,
  attack: { die: 'str', type: 'melee', modifier: -1 },
  effect: effect('STR melee attack, −1.', 'STÄ-Nahkampfangriff, −1.'),
}

const hammer: HeroMatEntry = {
  name: verified('Hammer', 'Hammer'),
  kind: 'weapon',
  free: false,
  attack: { die: 'str', type: 'melee', modifier: 0 },
  effect: effect('STR melee attack.', 'STÄ-Nahkampfangriff.'),
}

const research: HeroMatEntry = {
  name: guess('Research', 'Forschen'),
  kind: 'action',
  free: true,
  focusCost: 4,
  effect: effect(
    'Spend 4 Focus to discover a Spell.',
    '4 Fokus ausgeben, um einen Zauber zu entdecken.',
  ),
}

/** The eight base-game heroes, from the Dized Hero Mat Appendix (Sir Lanon checked on his mat). */
export const HEROES: readonly Hero[] = [
  {
    id: 'ethairna',
    set: 'base',
    name: guess('Ethairna', 'Ethairna'),
    title: guess('Elf Sorceress', 'Elfen-Zauberin'),
    stats: { health: 6, focus: 8, speed: 4, defense: 3, dice: { str: 1, agi: 2, int: 3 } },
    ability: {
      name: guess('Seeking Bolt', 'Suchender Blitz'),
      free: false,
      check: { die: 'int', target: 5 },
      focusCost: 2,
      effect: effect(
        '1 damage to a target up to 4 spaces away along a path.',
        '1 Schaden an einem Ziel bis zu 4 Felder entfernt entlang eines Weges.',
      ),
    },
    matEntries: [dagger, research],
  },
  {
    id: 'gerrund',
    set: 'base',
    name: guess('Gerrund the Blue', 'Gerrund der Blaue'),
    title: guess('Ancient Wizard', 'Uralter Zauberer'),
    stats: { health: 5, focus: 8, speed: 3, defense: 4, dice: { str: 1, agi: 2, int: 3 } },
    ability: {
      name: guess('Magic Arrow', 'Magischer Pfeil'),
      free: false,
      check: { die: 'int', target: 6 },
      focusCost: 2,
      effect: effect(
        '2 damage to a target up to 2 spaces away.',
        '2 Schaden an einem Ziel bis zu 2 Felder entfernt.',
      ),
    },
    matEntries: [dagger, research],
  },
  {
    id: 'grok',
    set: 'base',
    name: guess("Grok U'll", "Grok U'll"),
    title: guess('Half-Orc Barbarian', 'Halbork-Barbar'),
    stats: { health: 8, focus: 4, speed: 3, defense: 2, dice: { str: 3, agi: 2, int: 1 } },
    ability: {
      name: guess('Battle Rage', 'Kampfrausch'),
      free: false,
      focusCost: 3,
      effect: effect(
        '+2 on one melee or missile attack.',
        '+2 auf einen Nahkampf- oder Fernkampfangriff.',
      ),
    },
    matEntries: [
      {
        name: guess('Axe', 'Axt'),
        kind: 'weapon',
        free: false,
        attack: { die: 'str', type: 'melee', modifier: 1 },
        effect: effect('STR melee attack, +1.', 'STÄ-Nahkampfangriff, +1.'),
      },
      {
        name: guess('Sprint', 'Sprinten'),
        kind: 'action',
        free: true,
        focusCost: 1,
        effect: effect(
          'Spend 1 Focus: +1 Speed this turn.',
          '1 Fokus ausgeben: +1 Tempo in diesem Zug.',
        ),
      },
    ],
  },
  {
    id: 'moonblade',
    set: 'base',
    name: guess('Moonblade', 'Mondklinge'),
    title: guess('Wood Elf Rogue', 'Waldelfen-Schurke'),
    stats: { health: 6, focus: 5, speed: 5, defense: 3, dice: { str: 2, agi: 3, int: 1 } },
    ability: {
      name: guess('Shadow Walk', 'Schattenschritt'),
      free: false,
      check: { die: 'agi', target: 6 },
      focusCost: 3,
      effect: effect(
        'Move ignoring enemies, then 1 damage to every enemy in the space you end in.',
        'Bewegen und Gegner ignorieren, dann 1 Schaden an jedem Gegner im Zielfeld.',
      ),
    },
    matEntries: [
      dagger,
      {
        name: guess('Lockpick', 'Dietrich'),
        kind: 'action',
        free: true,
        focusCost: 2,
        effect: effect(
          'Spend 2 Focus to disarm a Trap.',
          '2 Fokus ausgeben, um eine Falle zu entschärfen.',
        ),
      },
    ],
  },
  {
    id: 'sir-lanon',
    set: 'base',
    name: verified('Sir Lanon', 'Sir Lanon'),
    title: verified('Human Paladin', 'Menschen-Paladin'),
    stats: { health: 8, focus: 5, speed: 3, defense: 5, dice: { str: 3, agi: 1, int: 2 } },
    ability: {
      name: verified('Divine Might', 'Göttliche Macht'),
      free: false,
      check: { die: 'int', target: 4 },
      focusCost: 2,
      effect: effect('Melee attack with +2.', 'Nahkampfangriff mit +2.'),
    },
    matEntries: [
      hammer,
      {
        name: verified('Healing Hands', 'Heilende Hand'),
        kind: 'action',
        free: true,
        focusCost: 2,
        effect: effect(
          'Spend 2 Focus: a hero within 1 room heals 2.',
          '2 Fokus ausgeben: ein Held bis 1 Raum entfernt heilt 2.',
        ),
      },
    ],
  },
  {
    id: 'thordin',
    set: 'base',
    name: guess('Thordin Firebraid', 'Thordin Feuerzopf'),
    title: guess('Dwarf Fighter', 'Zwergen-Krieger'),
    stats: { health: 7, focus: 5, speed: 3, defense: 4, dice: { str: 3, agi: 2, int: 1 } },
    ability: {
      name: guess('Stone Stance', 'Felsenstand'),
      free: false,
      focusCost: 2,
      effect: effect(
        '+2 Defense against a melee attack, even after the roll.',
        '+2 Verteidigung gegen einen Nahkampfangriff, auch nach dem Wurf.',
      ),
    },
    matEntries: [
      hammer,
      {
        name: guess('Shield Bash', 'Schildstoß'),
        kind: 'action',
        free: true,
        focusCost: 5,
        effect: effect(
          'Spend 5 Focus to kill 1 Goblin in your room.',
          '5 Fokus ausgeben, um 1 Goblin in deinem Raum zu töten.',
        ),
      },
    ],
  },
  {
    id: 'uliessa',
    set: 'base',
    name: guess('Uliessa', 'Uliessa'),
    title: guess('Dwarf Cleric', 'Zwergen-Klerikerin'),
    stats: { health: 6, focus: 7, speed: 4, defense: 5, dice: { str: 2, agi: 1, int: 3 } },
    ability: {
      name: guess('Heal', 'Heilen'),
      free: false,
      focusCost: 2,
      effect: effect(
        'When casting a Spell: a hero within 3 rooms heals 4.',
        'Beim Wirken eines Zaubers: ein Held bis 3 Räume entfernt heilt 4.',
      ),
    },
    matEntries: [hammer, research],
  },
  {
    id: 'wyn',
    set: 'base',
    name: guess('Wyn Keleas', 'Wyn Keleas'),
    title: guess('Elf Ranger', 'Elfen-Waldläufer'),
    stats: { health: 7, focus: 5, speed: 4, defense: 3, dice: { str: 2, agi: 3, int: 1 } },
    ability: {
      name: guess('Stealth', 'Schleichen'),
      free: true,
      focusCost: 2,
      effect: effect('Move through enemies.', 'Durch Gegner hindurch bewegen.'),
    },
    matEntries: [
      dagger,
      {
        name: guess('Bow', 'Bogen'),
        kind: 'weapon',
        free: false,
        attack: { die: 'agi', type: 'missile', modifier: -1 },
        effect: effect(
          'AGI missile attack up to 2 rooms in a straight line, −1.',
          'GES-Fernkampfangriff bis 2 Räume in gerader Linie, −1.',
        ),
      },
    ],
  },
]

export function heroById(id: string): Hero | undefined {
  return HEROES.find((hero) => hero.id === id)
}

const isPositiveInt = (n: number) => Number.isInteger(n) && n > 0
const isOptionalCount = (n: number | undefined) =>
  n === undefined || (Number.isInteger(n) && n >= 0)

/** A custom hero needs a name and positive maximum Health and Focus; the rest is optional. */
export function isValidCustomHero(input: CustomHeroInput): boolean {
  return (
    input.name.trim().length > 0 &&
    isPositiveInt(input.maxHealth) &&
    isPositiveInt(input.maxFocus) &&
    isOptionalCount(input.speed) &&
    isOptionalCount(input.defense) &&
    Object.values(input.dice ?? {}).every(isOptionalCount)
  )
}
