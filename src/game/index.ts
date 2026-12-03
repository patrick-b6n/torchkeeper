/**
 * Game rules as pure functions: `(game, …) => game`. They never mutate their input and
 * return the same object when nothing changed, so the store can skip no-op undo steps.
 * The store (`@/store/game`) turns each call into one undo step.
 */
export * from './types'
export { createGame } from './create'
export {
  canRest,
  changeHeroFocus,
  changeHeroHealth,
  coveredMatEntries,
  isUnconscious,
  restHero,
} from './heroes'
export {
  cardSlotType,
  CUSTOM_ITEM_MAX_LENGTH,
  discardItem,
  EQUIPMENT_SLOT_TYPES,
  equipItem,
  equippedCount,
  findCard,
  legendarySets,
  swapHands,
  type CardLocation,
  type LegendarySetProgress,
} from './equipment'
export {
  addGoblin,
  advanceTorch,
  dismissAlert,
  killGoblin,
  moveTorch,
  nextGoblin,
  resolveGoblinEncounter,
  torchEvents,
  type RuleOptions,
  type TorchMove,
} from './events'
export {
  canUncoverAltar,
  damageBoss,
  enterLair,
  healBoss,
  healTarget,
  isAltarCovered,
  isBossBlocked,
  isBossDefeated,
  isMarkerBlocked,
  nextAltarToCover,
  nextBossMarker,
  setAltarCovered,
} from './boss'
export {
  addMinion,
  changeMinionHealth,
  CUSTOM_MINION_NAME_MAX_LENGTH,
  canEnterLair,
  isLairOpen,
  isValidCustomMinion,
  minionsInPlay,
  removeMinion,
} from './minions'
export {
  activeTorchLayout,
  nudgeTorch,
  placeTorch,
  raiseTorch,
  skullSpace,
  startSpace,
  stepsToSkull,
} from './torch'
export { exhaustDungeon, isGameOver } from './end'
export {
  FINISHED_GAME_SCHEMA_VERSION,
  heroKey,
  historyTotals,
  isFinishedGame,
  playTime,
  summarizeGame,
  type BossRecord,
  type FinishedGame,
  type FinishedHero,
  type HeroRecord,
  type HistoryTotals,
} from './history'
export { GAME_SCHEMA_VERSION, isGame, migrateGame } from './schema'
