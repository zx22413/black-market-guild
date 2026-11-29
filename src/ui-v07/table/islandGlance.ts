import { joinList, t } from '../../i18n';
import { eventsOn, producedFor, type GoodId, type IslandId, type RoleId, type Rules } from '../../v07/game';

// What each island does, as a few icon-and-number items for a quick look. This is only a summary
// for the screen: the sentences in ISLAND_TEXT (docs/game-design.md §11.2) stay the rule text and
// are what the player reads on hover or tap, so keep the two in step.

export type GlanceIcon = { readonly kind: 'good'; readonly good: GoodId } | { readonly kind: 'role'; readonly role: RoleId } | { readonly kind: 'ship' };

export interface GlanceItem {
  /** A bonus (+) or a drawback (−). */
  readonly sign: 1 | -1;
  readonly icon: GlanceIcon;
  /** A few characters at most. */
  readonly text: string;
}

const good = (g: GoodId): GlanceIcon => ({ kind: 'good', good: g });
const role = (r: RoleId): GlanceIcon => ({ kind: 'role', role: r });
const ship: GlanceIcon = { kind: 'ship' };

/** An item whose text is looked up when it is read, so it is right in whichever language is current by then. */
const item = (sign: 1 | -1, icon: GlanceIcon, text: () => string): GlanceItem => ({
  sign,
  icon,
  get text() {
    return text();
  },
});
const uncoverableArms = (): string => t('shared.glance.armsUncover');

export const ISLAND_GLANCE: Readonly<Record<IslandId, readonly GlanceItem[]>> = {
  'spice-isles': [
    item(1, good('spice'), () => t('shared.glance.spiceKeep')),
    item(1, good('spice'), () => t('shared.glance.spiceHigh')),
    item(-1, ship, () => t('shared.glance.spiceFee')),
  ],
  'pirate-cove': [item(1, role('pirate'), () => t('shared.glance.pirateMinus')), item(-1, role('guard'), () => t('shared.glance.roleFee25'))],
  lumber: [item(1, ship, () => t('shared.glance.capPlus')), item(-1, ship, () => t('shared.glance.perShipFee'))],
  mine: [item(1, good('iron'), () => t('shared.glance.perRound')), item(-1, good('wood'), () => t('shared.glance.woodRounds', { rounds: joinList(['1', '4']) }))],
  'smuggler-port': [
    item(1, good('arms'), () => t('shared.glance.perRound')),
    item(1, ship, () => t('shared.glance.phantomFree')),
    item(-1, good('arms'), uncoverableArms),
    item(-1, role('guard'), () => t('shared.glance.roleFee50')),
  ],
  'free-port': [item(1, ship, () => t('shared.glance.gamblerFree')), item(-1, ship, () => t('shared.glance.capMinus'))],
  fortress: [item(1, role('guard'), () => t('shared.glance.guardPlus')), item(-1, role('pirate'), () => t('shared.glance.roleFee25'))],
  lighthouse: [
    item(1, ship, () => t('shared.glance.sailPlus')),
    item(1, role('customs'), () => t('shared.glance.customsFree')),
    item(-1, ship, () => t('shared.glance.finalCap5')),
  ],
};

/** The glance items under `rules`: the V0.8 prototype (rules.v08.islands, not rules) changes the free port and the lighthouse. */
export function islandGlance(rules: Rules, island: IslandId): readonly GlanceItem[] {
  const { freePortFeePercent, ownShipMinRaw, capBonusOnly } = rules.v08.islands;
  if (island === 'free-port' && freePortFeePercent > 0) {
    return [{ sign: 1, icon: ship, text: freePortFeePercent === 50 ? t('shared.glance.feeHalf') : t('shared.glance.feePercent', { percent: freePortFeePercent }) }];
  }
  if (island === 'mine' && eventsOn(rules)) {
    // The event deck runs up to v08.events.maxRounds, so the wood rounds go on past round 4 (labels.ts islandText).
    const rounds = Array.from({ length: rules.v08.events.maxRounds }, (_, i) => i + 1).filter((r) => producedFor(rules, 'mine', r).wood > 0);
    const gap = rounds.length > 1 ? rounds[1]! - rounds[0]! : 0;
    const even = gap > 0 && rounds.every((r, i) => i === 0 || r - rounds[i - 1]! === gap);
    return ISLAND_GLANCE.mine.map((item) => (item.sign === -1 ? { ...item, text: even ? t('shared.glance.woodEvery', { gap }) : t('shared.glance.woodRounds', { rounds: joinList(rounds.map(String)) }) } : item));
  }
  if (island === 'lighthouse' && capBonusOnly === 1) {
    // V0.8 (2026-11-29): the +1 only tops up to the cap, and nothing else is capped (labels.ts islandText).
    const cap = rules.islands.traits.lighthouse.ownShipFinalCap;
    return ISLAND_GLANCE.lighthouse.filter((item) => item.sign === 1).map((item, i) => (i === 0 ? { ...item, text: t('shared.glance.sailPlusCap', { min: ownShipMinRaw, cap }) } : item));
  }
  if (island === 'lighthouse' && ownShipMinRaw > 0) {
    return ISLAND_GLANCE.lighthouse.map((item, i) => (i === 0 ? { ...item, text: t('shared.glance.sailPlusMin', { min: ownShipMinRaw }) } : item));
  }
  if (island === 'smuggler-port' && rules.islands.traits['smuggler-port'].armsUncoverable !== 1) {
    // V0.8 (2026-11-29): its arms can be covered, so that drawback goes (labels.ts islandText).
    return ISLAND_GLANCE['smuggler-port'].filter((item) => item.text !== uncoverableArms());
  }
  return ISLAND_GLANCE[island];
}
