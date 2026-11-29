import { effect, guess } from './names'
import type { Check, Spell } from './types'

const spell = (
  id: string,
  name: Spell['name'],
  check: Check,
  focusCost: number,
  e: Spell['effect'],
): Spell => ({ id, set: 'base', name, check, focusCost, effect: e })

const int = (target: number): Check => ({ die: 'int', target })
const any = (target: number): Check => ({ die: 'any', target })

/** All 14 base-game spells. */
export const SPELLS: readonly Spell[] = [
  spell(
    'chain-lightning',
    guess('Chain Lightning', 'Kettenblitz'),
    int(6),
    3,
    effect(
      '1 damage to up to 2 targets within 2.',
      '1 Schaden an bis zu 2 Zielen bis 2 Felder entfernt.',
    ),
  ),
  spell(
    'claw-of-darkness',
    guess('Claw of Darkness', 'Klaue der Finsternis'),
    int(6),
    4,
    effect(
      '3 damage up to 2 spaces away; if the check fails, torch −1.',
      '3 Schaden bis 2 Felder entfernt; misslingt die Probe, Fackel −1.',
    ),
  ),
  spell(
    'conjurers-gambit',
    guess("Conjurer's Gambit", 'Gambit des Beschwörers'),
    int(7),
    5,
    effect(
      '4 damage up to 3 spaces away; if the check fails, add a goblin.',
      '4 Schaden bis 3 Felder entfernt; misslingt die Probe, kommt ein Goblin hinzu.',
    ),
  ),
  spell(
    'cloud-of-death',
    guess('Cloud of Death', 'Todeswolke'),
    int(6),
    4,
    effect('2 damage to every enemy within 1.', '2 Schaden an jedem Gegner bis 1 Feld entfernt.'),
  ),
  spell(
    'dark-bargain',
    guess('Dark Bargain', 'Dunkler Pakt'),
    int(7),
    4,
    effect(
      'Heroes within 2 heal to full; add a goblin.',
      'Helden bis 2 Felder entfernt heilen vollständig; ein Goblin kommt hinzu.',
    ),
  ),
  spell(
    'delvers-luck',
    guess("Delver's Luck", 'Glück des Höhlengängers'),
    any(7),
    4,
    effect(
      'Take an extra action with +3 on its check.',
      'Eine zusätzliche Aktion mit +3 auf ihre Probe.',
    ),
  ),
  spell(
    'dungeon-scry',
    guess('Dungeon Scry', 'Kerkerschau'),
    any(5),
    2,
    effect(
      'Reveal a room, then take an extra move or action.',
      'Einen Raum aufdecken, dann eine zusätzliche Bewegung oder Aktion.',
    ),
  ),
  spell(
    'eagles-swiftness',
    guess("Eagle's Swiftness", 'Schnelligkeit des Adlers'),
    int(3),
    3,
    effect('Missile attack with a weapon, +3.', 'Fernkampfangriff mit einer Waffe, +3.'),
  ),
  spell(
    'elemental-charge',
    guess('Elemental Charge', 'Elementarer Ansturm'),
    any(5),
    2,
    effect(
      'Move, then 2 damage to everything in the space you end in.',
      'Bewegen, dann 2 Schaden an allem im Zielfeld.',
    ),
  ),
  spell(
    'fireball',
    guess('Fireball', 'Feuerball'),
    int(7),
    6,
    effect('4 damage up to 2 spaces away.', '4 Schaden bis 2 Felder entfernt.'),
  ),
  spell(
    'giants-strength',
    guess("Giant's Strength", 'Stärke des Riesen'),
    int(3),
    3,
    effect('Melee attack with a weapon, +3.', 'Nahkampfangriff mit einer Waffe, +3.'),
  ),
  spell(
    'holy-abundance',
    guess('Holy Abundance', 'Heiliger Überfluss'),
    int(5),
    4,
    effect(
      'Heroes within 4 heal 3 and gain 2 Focus.',
      'Helden bis 4 Felder entfernt heilen 3 und erhalten 2 Fokus.',
    ),
  ),
  spell(
    'invisibility',
    guess('Invisibility', 'Unsichtbarkeit'),
    any(5),
    2,
    effect(
      'Move ignoring enemies, then take an extra action.',
      'Bewegen und Gegner ignorieren, dann eine zusätzliche Aktion.',
    ),
  ),
  spell(
    'tempest-of-arrows',
    guess('Tempest of Arrows', 'Pfeilsturm'),
    int(6),
    5,
    effect(
      '1 damage to everything within 1, plus 2 damage to one target within 3.',
      '1 Schaden an allem bis 1 Feld entfernt, dazu 2 Schaden an einem Ziel bis 3 Felder entfernt.',
    ),
  ),
]

export function spellById(id: string): Spell | undefined {
  return SPELLS.find((s) => s.id === id)
}
