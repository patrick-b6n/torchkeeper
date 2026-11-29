import { effect, guess } from './names'
import type { LegendarySet, LegendarySetId, Loot } from './types'

export const LEGENDARY_SETS: readonly LegendarySet[] = [
  {
    id: 'bear',
    name: guess('Bear', 'Bär'),
    bonus: {
      2: effect('Melee attacks +1.', 'Nahkampfangriffe +1.'),
      3: effect('Melee attacks +2.', 'Nahkampfangriffe +2.'),
      4: effect('Melee attacks +3.', 'Nahkampfangriffe +3.'),
    },
  },
  {
    id: 'lion',
    name: guess('Lion', 'Löwe'),
    bonus: {
      2: effect('Heal 1 on a melee attack.', 'Bei einem Nahkampfangriff 1 heilen.'),
      3: effect('Heal 2 on a melee attack.', 'Bei einem Nahkampfangriff 2 heilen.'),
      4: effect('Heal 3 on a melee attack.', 'Bei einem Nahkampfangriff 3 heilen.'),
    },
  },
  {
    id: 'panther',
    name: guess('Panther', 'Panther'),
    bonus: {
      2: effect('Missile attacks +1.', 'Fernkampfangriffe +1.'),
      3: effect('Missile attacks +2.', 'Fernkampfangriffe +2.'),
      4: effect('Missile attacks +3.', 'Fernkampfangriffe +3.'),
    },
  },
  {
    id: 'phoenix',
    name: guess('Phoenix', 'Phönix'),
    bonus: {
      2: effect(
        'Gain 1 Focus when casting a Spell.',
        'Beim Wirken eines Zaubers 1 Fokus erhalten.',
      ),
      3: effect(
        'Gain 2 Focus when casting a Spell.',
        'Beim Wirken eines Zaubers 2 Fokus erhalten.',
      ),
      4: effect(
        'Gain 3 Focus when casting a Spell.',
        'Beim Wirken eines Zaubers 3 Fokus erhalten.',
      ),
    },
  },
]

const standard = (id: string, name: Loot['name'], type: Loot['type'], e: Loot['effect']): Loot => ({
  id,
  set: 'base',
  name,
  type,
  rarity: 'standard',
  effect: e,
})

const legendary = (
  id: string,
  legendarySet: LegendarySetId,
  name: Loot['name'],
  type: Loot['type'],
  e: Loot['effect'],
): Loot => ({ id, set: 'base', name, type, rarity: 'legendary', legendarySet, effect: e })

/** All 26 base-game loot cards: 10 standard, 16 legendary (4 sets of 4). */
export const LOOT: readonly Loot[] = [
  standard(
    'amethyst-figurine',
    guess('Amethyst Figurine', 'Amethyst-Figur'),
    'trinket',
    effect('+1 INT die (max 3).', '+1 INT-Würfel (höchstens 3).'),
  ),
  standard(
    'jade-figurine',
    guess('Jade Figurine', 'Jade-Figur'),
    'trinket',
    effect('+1 AGI die (max 3).', '+1 GES-Würfel (höchstens 3).'),
  ),
  standard(
    'ruby-figurine',
    guess('Ruby Figurine', 'Rubin-Figur'),
    'trinket',
    effect('+1 STR die (max 3).', '+1 STÄ-Würfel (höchstens 3).'),
  ),
  standard(
    'crossbow',
    guess('Crossbow', 'Armbrust'),
    'hand',
    effect(
      'AGI missile attack up to 3 spaces in a straight line, +1; gain 1 Focus per missile attack.',
      'GES-Fernkampfangriff bis 3 Felder in gerader Linie, +1; 1 Fokus pro Fernkampfangriff.',
    ),
  ),
  standard(
    'cursed-dragonscale',
    guess('Cursed Dragonscale', 'Verfluchte Drachenschuppe'),
    'garb',
    effect(
      '−1 Defense; +1 on STR, AGI and INT checks.',
      '−1 Verteidigung; +1 auf STÄ-, GES- und INT-Proben.',
    ),
  ),
  standard(
    'elven-chain',
    guess('Elven Chain', 'Elfenkettenhemd'),
    'garb',
    effect('+1 Defense, +1 Speed.', '+1 Verteidigung, +1 Tempo.'),
  ),
  standard(
    'hook-shot',
    guess('Hook Shot', 'Enterhaken'),
    'hand',
    effect(
      'STR melee attack +1, or AGI missile attack 1 space +1.',
      'STÄ-Nahkampfangriff +1 oder GES-Fernkampfangriff 1 Feld +1.',
    ),
  ),
  standard(
    'spiked-buckler',
    guess('Spiked Buckler', 'Stachelschild'),
    'hand',
    effect(
      '+1 Defense against melee; +1 on STR attacks.',
      '+1 Verteidigung im Nahkampf; +1 auf STÄ-Angriffe.',
    ),
  ),
  standard(
    'sun-hammer',
    guess('Sun Hammer', 'Sonnenhammer'),
    'hand',
    effect(
      'STR melee attack +1; gain 1 Focus per melee attack.',
      'STÄ-Nahkampfangriff +1; 1 Fokus pro Nahkampfangriff.',
    ),
  ),
  standard(
    'violet-cape',
    guess('Violet Cape', 'Violetter Umhang'),
    'garb',
    effect(
      '+1 Defense against missile attacks and Spells; +1 on INT checks.',
      '+1 Verteidigung gegen Fernkampf und Zauber; +1 auf INT-Proben.',
    ),
  ),

  legendary(
    'great-axe-of-the-bear',
    'bear',
    guess('Great Axe of the Bear', 'Große Axt des Bären'),
    'hand',
    effect('STR melee attack +2; −1 Speed.', 'STÄ-Nahkampfangriff +2; −1 Tempo.'),
  ),
  legendary(
    'studded-jerkin-of-the-bear',
    'bear',
    guess('Studded Jerkin of the Bear', 'Beschlagenes Wams des Bären'),
    'garb',
    effect('+1 Defense against melee.', '+1 Verteidigung im Nahkampf.'),
  ),
  legendary(
    'throwing-axes-of-the-bear',
    'bear',
    guess('Throwing Axes of the Bear', 'Wurfäxte des Bären'),
    'hand',
    effect('STR missile attack up to 2 spaces, +2.', 'STÄ-Fernkampfangriff bis 2 Felder, +2.'),
  ),
  legendary(
    'war-horn-of-the-bear',
    'bear',
    guess('War Horn of the Bear', 'Kriegshorn des Bären'),
    'trinket',
    effect(
      'Free, 2 Focus: move enemies within 4 up to 2 spaces.',
      'Frei, 2 Fokus: Gegner bis 4 Felder entfernt um bis zu 2 Felder bewegen.',
    ),
  ),
  legendary(
    'greaves-of-the-lion',
    'lion',
    guess('Greaves of the Lion', 'Beinschienen des Löwen'),
    'trinket',
    effect('+1 Speed.', '+1 Tempo.'),
  ),
  legendary(
    'long-sword-of-the-lion',
    'lion',
    guess('Long Sword of the Lion', 'Langschwert des Löwen'),
    'hand',
    effect(
      'STR melee attack +1; spend 2 Focus for another +1.',
      'STÄ-Nahkampfangriff +1; 2 Fokus für weitere +1.',
    ),
  ),
  legendary(
    'platemail-of-the-lion',
    'lion',
    guess('Platemail of the Lion', 'Plattenpanzer des Löwen'),
    'garb',
    effect('+1 Defense.', '+1 Verteidigung.'),
  ),
  legendary(
    'shield-of-the-lion',
    'lion',
    guess('Shield of the Lion', 'Schild des Löwen'),
    'hand',
    effect(
      '+1 Defense against melee; once per attack, reroll 1 hero die.',
      '+1 Verteidigung im Nahkampf; einmal pro Angriff 1 Heldenwürfel neu werfen.',
    ),
  ),
  legendary(
    'claw-of-the-panther',
    'panther',
    guess('Claw of the Panther', 'Klaue des Panthers'),
    'hand',
    effect('AGI melee attack +1.', 'GES-Nahkampfangriff +1.'),
  ),
  legendary(
    'cloak-of-the-panther',
    'panther',
    guess('Cloak of the Panther', 'Umhang des Panthers'),
    'garb',
    effect('Stealth: move through enemies.', 'Schleichen: durch Gegner hindurch bewegen.'),
  ),
  legendary(
    'glove-of-the-panther',
    'panther',
    guess('Glove of the Panther', 'Handschuh des Panthers'),
    'trinket',
    effect('+1 on AGI checks.', '+1 auf GES-Proben.'),
  ),
  legendary(
    'long-bow-of-the-panther',
    'panther',
    guess('Long Bow of the Panther', 'Langbogen des Panthers'),
    'hand',
    effect(
      'AGI missile attack up to 4 spaces, or spend 3 Focus to hit everything within 1.',
      'GES-Fernkampfangriff bis 4 Felder, oder 3 Fokus: alles bis 1 Feld entfernt treffen.',
    ),
  ),
  legendary(
    'great-staff-of-the-phoenix',
    'phoenix',
    guess('Great Staff of the Phoenix', 'Großer Stab des Phönix'),
    'hand',
    effect('INT missile attack up to 3 spaces.', 'INT-Fernkampfangriff bis 3 Felder.'),
  ),
  legendary(
    'ring-of-the-phoenix',
    'phoenix',
    guess('Ring of the Phoenix', 'Ring des Phönix'),
    'trinket',
    effect(
      'Damage Spells deal +1 damage to one target.',
      'Schadenszauber verursachen +1 Schaden an einem Ziel.',
    ),
  ),
  legendary(
    'robes-of-the-phoenix',
    'phoenix',
    guess('Robes of the Phoenix', 'Roben des Phönix'),
    'garb',
    effect(
      'Free, 2 Focus: teleport to a revealed room (not the Boss Mat).',
      'Frei, 2 Fokus: in einen aufgedeckten Raum teleportieren (nicht auf die Boss-Tafel).',
    ),
  ),
  legendary(
    'spell-tome-of-the-phoenix',
    'phoenix',
    guess('Spell Tome of the Phoenix', 'Zauberbuch des Phönix'),
    'hand',
    effect('+1 on INT checks.', '+1 auf INT-Proben.'),
  ),
]

export function lootById(id: string): Loot | undefined {
  return LOOT.find((card) => card.id === id)
}
