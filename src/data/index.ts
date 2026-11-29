/**
 * Static game data for Tiny Epic Dungeons (base game). Names are `{ en, de, deVerified }`,
 * effects are short summaries in our own words, and every entry has a stable `id`.
 */
export * from './types'
export { HEROES, heroById, isValidCustomHero } from './heroes'
export { LEGENDARY_SETS, LOOT, lootById } from './loot'
export { SPELLS, spellById } from './spells'
export {
  BOSS_HEALTH_MAX,
  BOSSES,
  bossById,
  GOBLIN_HEALTH,
  GOBLINS,
  goblinBySlot,
  MINIONS,
  minionById,
} from './enemies'
export { TORCH_LAYOUTS, torchStart } from './torch'
export {
  EQUIPMENT_SLOTS,
  HERO_COUNTS,
  lairHeartSlots,
  MINION_KILL_TORCH,
  REST,
  SOLO_HERO_COUNT,
} from './rules'
