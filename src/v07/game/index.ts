// Public API of the V0.7 rules engine (docs/game-design.md). UI, bots and the match runner must
// import from here only. Lives in src/v07 until the migration cuts over (docs/v07-migration-plan.md).
export { createMatch, applyAction } from './engine';
export type { MatchConfig } from './engine';
export { getPendingDecisions, getLegalActions, buildingCost, GUESSABLE_ROLES } from './decisions';
export { getPlayerView } from './view';
export type { PlayerView, PublicPlayer, ViewShip } from './view';
export { RULES_V07, RULES_BUILDINGS, RULES_V08, RULES_CURRENT, NEUTRAL_TRAIT, arrivalIncomePercent, shipDelay, shipFinalCap, shipTypeAvailable, shipIncomePercent, shipSinks } from './rules';
export type { BuildingRule, IslandTrait, Rules } from './rules';
export type { CrateTable, V08Rules } from './v08-rules';
export { V08_OFF } from './v08-rules';
export {
  applyMaterial,
  byPriceDesc,
  crateTerms,
  cratesOn,
  extraDieFrom,
  facilityOf,
  hasVariant,
  materialCost,
  materialOptions,
  materialsOn,
  privateCapacity,
  protectedGoods,
  rerolls,
  salvageCount,
  skillLevel,
  stormShielded,
  takeHighest,
  takeLost,
  v08On,
} from './v08';
export type { CrateContext, CrateTerms } from './v08';
export {
  activeTide,
  arrivalLoot,
  beaconShift,
  crashShieldActs,
  bossSide,
  darkNight,
  diceToRoll,
  dropMultiplier,
  eventShift,
  eventsOn,
  flipCardFor,
  coveredArmsLoss,
  inspectionAllowance,
  moonlessShift,
  nextRoundTide,
  noPriceDrop,
  islandFaded,
  ownShipApplies,
  capIslandShift,
  ownShipShift,
  pirateModifier,
  rushValue,
  seaFogShift,
  stormTideLossActs,
  TIDE_CARD,
  tideDropMultiplier,
  tideInspectionShift,
  tidePirateShift,
  tideShift,
} from './v08-events';
export { buildingValue } from './scoring';
export { priceAt } from './goods';
export { capacityFor, cooldownFor, producedFor, roleFee, shipCostFor, shipFinalCapFor, shipTypeAvailableFor, traitOf } from './islands';
export { createRng, createRngFromState } from './rng';
export type { Rng, RngState } from './rng';
export * from './types';
