import type { ComponentType } from 'react'

import { m } from '@/paraglide/messages'

import {
  AltarIcon,
  DefenseIcon,
  DieIcon,
  EnemyActionIcon,
  FocusIcon,
  GarbSlotIcon,
  GoblinIcon,
  HandSlotIcon,
  HeartIcon,
  KeyIcon,
  SkullIcon,
  SpeedIcon,
  SpellSlotIcon,
  TorchIcon,
  TrinketSlotIcon,
  type IconProps,
} from './icons'

/** Every icon, in styleguide order. */
export const ICON_NAMES = [
  'health',
  'focus',
  'speed',
  'defense',
  'torch',
  'skull',
  'goblin',
  'enemyAction',
  'key',
  'altar',
  'dieStr',
  'dieAgi',
  'dieInt',
  'slotHand',
  'slotGarb',
  'slotTrinket',
  'slotSpell',
] as const

export type IconName = (typeof ICON_NAMES)[number]

type IconEntry = { Icon: ComponentType<IconProps>; label: () => string }

const DieStr = (p: IconProps) => DieIcon({ ...p, kind: 'str' })
const DieAgi = (p: IconProps) => DieIcon({ ...p, kind: 'agi' })
const DieInt = (p: IconProps) => DieIcon({ ...p, kind: 'int' })

/** Every icon with its localized name. The name doubles as the icon's accessible label. */
export const ICONS: Record<IconName, IconEntry> = {
  health: { Icon: HeartIcon, label: m.icon_health },
  focus: { Icon: FocusIcon, label: m.icon_focus },
  speed: { Icon: SpeedIcon, label: m.icon_speed },
  defense: { Icon: DefenseIcon, label: m.icon_defense },
  torch: { Icon: TorchIcon, label: m.icon_torch },
  skull: { Icon: SkullIcon, label: m.icon_skull },
  goblin: { Icon: GoblinIcon, label: m.icon_goblin },
  enemyAction: { Icon: EnemyActionIcon, label: m.icon_enemy_action },
  key: { Icon: KeyIcon, label: m.icon_key },
  altar: { Icon: AltarIcon, label: m.icon_altar },
  dieStr: { Icon: DieStr, label: m.icon_die_str },
  dieAgi: { Icon: DieAgi, label: m.icon_die_agi },
  dieInt: { Icon: DieInt, label: m.icon_die_int },
  slotHand: { Icon: HandSlotIcon, label: m.icon_slot_hand },
  slotGarb: { Icon: GarbSlotIcon, label: m.icon_slot_garb },
  slotTrinket: { Icon: TrinketSlotIcon, label: m.icon_slot_trinket },
  slotSpell: { Icon: SpellSlotIcon, label: m.icon_slot_spell },
}
