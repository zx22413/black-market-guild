import { joinList, labels, t } from '../i18n';
import { RULES_CURRENT, eventsOn, priceAt, producedFor, type BuildingId, type CashReason, type GoodId, type IslandId, type RoleId, type Rules, type ShipTypeId, type VoyageEventId } from '../v07/game';

// Names and short texts below restate docs/game-design.md (V0.8): §6.1, §9.4, §10, §11.2, §12. BUILDING_* are the
// old V0.7 buildings (RULES_BUILDINGS); the V0.8 buildings and ship skills are in table/v08Text.ts.
// Do not add rules here; change the design document first.

/** The market island at the middle of the table (§1), where every ship sails to sell (§7). */
export const marketIslandLabel = (): string => t('market.island');
export const marketIslandText = (): string => t('market.text');

export const GOOD_LABELS = labels<GoodId>('good', ['wood', 'iron', 'spice', 'arms']);

const ROLE_IDS: readonly RoleId[] = ['customs', 'guard', 'pirate', 'smuggler', 'diplomat'];
export const ROLE_LABELS = labels<RoleId>('role', ROLE_IDS);

/** §9.4, one line per role. */
export const ROLE_TEXT = labels<RoleId>('role', ROLE_IDS, '.text');

export const BUILDING_LABELS = labels<BuildingId>('building', ['shipyard', 'insurance', 'salvage', 'exchange']);

/** §10.2 */
export const BUILDING_TEXT: Readonly<Record<BuildingId, string>> = {
  get shipyard() {
    return t('building.shipyard.text');
  },
  get insurance() {
    return t('building.insurance.text', { payout: RULES_CURRENT.buildings.insurance.payout });
  },
  get salvage() {
    return t('building.salvage.text', { units: RULES_CURRENT.buildings.salvage.unitsPerShip, max: RULES_CURRENT.buildings.salvage.maxPerRound });
  },
  get exchange() {
    return t('building.exchange.text');
  },
};

/** §9.6: what being wanted means, for the hover on the wanted mark. */
export const wantedText = (lootBonus: number): string => t('wanted.text', { bonus: lootBonus });

/** How the final standing is counted (§13); also what the rules panel says under 計分. */
export const wealthRuleText = (): string => t('wealth.rule');

const ISLAND_IDS: readonly IslandId[] = ['spice-isles', 'pirate-cove', 'lumber', 'mine', 'smuggler-port', 'free-port', 'fortress', 'lighthouse'];
export const ISLAND_LABELS = labels<IslandId>('island', ISLAND_IDS);

const islandLines = (island: IslandId): { readonly pro: string; readonly con: string } => ({
  get pro() {
    return t(`island.${island}.pro`);
  },
  get con() {
    return t(`island.${island}.con`);
  },
});

/** §11.2 */
export const ISLAND_TEXT: Readonly<Record<IslandId, { readonly pro: string; readonly con: string }>> = Object.fromEntries(
  ISLAND_IDS.map((island) => [island, islandLines(island)]),
) as Record<IslandId, { readonly pro: string; readonly con: string }>;

/**
 * An island's lines under `rules`: ISLAND_TEXT is V0.7.1 (§11.2 before 2026-11-23); the two islands V0.8 changes
 * (rules.v08.islands) get their V0.8 lines, worded from the rules' own numbers.
 */
export function islandText(rules: Rules, island: IslandId): { readonly pro: string; readonly con: string } {
  const { freePortFeePercent, ownShipMinRaw, capBonusOnly } = rules.v08.islands;
  if (island === 'free-port' && freePortFeePercent > 0) {
    return { pro: freePortFeePercent === 50 ? t('island.free-port.pro.half') : t('island.free-port.pro.percent', { percent: freePortFeePercent }), con: t('island.none') };
  }
  if (island === 'mine' && eventsOn(rules)) {
    // The event deck (V0.8) runs up to v08.events.maxRounds, so the wood rounds go on past round 4.
    const rounds = Array.from({ length: rules.v08.events.maxRounds }, (_, i) => i + 1).filter((r) => producedFor(rules, 'mine', r).wood > 0);
    return { ...ISLAND_TEXT.mine, con: t('island.mine.con.rounds', { rounds: joinList(rounds.map(String)) }) };
  }
  if (island === 'lighthouse' && capBonusOnly === 1) {
    // V0.8 (2026-11-29): the island's cap only holds back its own +1, so the lighthouse has no drawback left.
    const trait = rules.islands.traits.lighthouse;
    return { pro: t('island.lighthouse.pro.capBonus', { min: ownShipMinRaw, modifier: trait.ownShipModifier, cap: trait.ownShipFinalCap }), con: t('island.none') };
  }
  if (island === 'lighthouse' && ownShipMinRaw > 0) {
    return { pro: t('island.lighthouse.pro.minRaw', { min: ownShipMinRaw }), con: t('island.lighthouse.con.minRaw') };
  }
  if (island === 'smuggler-port' && rules.islands.traits['smuggler-port'].armsUncoverable !== 1) {
    // V0.8 (2026-11-29): the smuggler port's arms can be covered like anyone's; only the guard's fee is left.
    return { ...ISLAND_TEXT['smuggler-port'], con: t('island.smuggler-port.con.guardFee', { fee: rules.islands.traits['smuggler-port'].feeDelta.guard }) };
  }
  return ISLAND_TEXT[island];
}

export const VOYAGE_EVENT_LABELS = labels<VoyageEventId>('event', ['tailwind', 'storm', 'sea-fog', 'moonless-night', 'black-market-rush', 'calm-seas']);

/** §12 */
export const VOYAGE_EVENT_TEXT = labels<VoyageEventId>('event', ['tailwind', 'storm', 'sea-fog', 'moonless-night', 'black-market-rush', 'calm-seas'], '.text');

/** Experiment (docs/proposals/2026-11-ship-bays.md, not a decided rule): the five ship types. */
export const SHIP_TYPE_LABELS = labels<ShipTypeId>('ship', ['standard', 'gambler', 'freighter', 'hidden', 'breaker']);

/** What sets a ship type apart besides its curve; null when nothing does. */
export const SHIP_TYPE_TEXT: Readonly<Record<ShipTypeId, string | null>> = {
  standard: null,
  gambler: null,
  get freighter() {
    return t('ship.freighter.text');
  },
  get hidden() {
    return t('ship.hidden.text');
  },
  get breaker() {
    return t('ship.breaker.text');
  },
};

export const CASH_REASON_LABELS = labels<CashReason>('cash', [
  'build',
  'ship-cost',
  'sale',
  'role-fee',
  'smuggling',
  'smuggling-fine',
  'smuggling-confiscated',
  'smuggling-seized',
  'goods-confiscated',
  'pirate-loot',
  'insurance',
  'exchange-commission',
  'diplomat-take',
  'diplomat-refund',
  // V0.8 simulation prototype only (never in the live rules).
  'salvage-sale',
  'pirate-toll',
  'armory-refund',
  'armory-fine',
  'tradehouse-buyout',
]);

/** A good's price-track cell to G per unit: the display of §7.1 (each good has its own track). */
export const stepLabel = (good: GoodId, step: number): string => String(priceAt(RULES_CURRENT, good, step));
