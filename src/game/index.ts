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
export { addMinion, changeMinionHealth, isLairOpen, minionsInPlay } from './minions'
export {
  activeTorchLayout,
  nudgeTorch,
  placeTorch,
  raiseTorch,
  skullSpace,
  startSpace,
  stepsToSkull,
} from './torch'
export { GAME_SCHEMA_VERSION, isGame, migrateGame } from './schema'
