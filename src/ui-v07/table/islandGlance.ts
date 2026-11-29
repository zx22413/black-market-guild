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
const UNCOVERABLE_ARMS = '軍火不能被掩護';

export const ISLAND_GLANCE: Readonly<Record<IslandId, readonly GlanceItem[]>> = {
  'spice-isles': [
    { sign: 1, icon: good('spice'), text: '不壞・每回合 +1' },
    { sign: 1, icon: good('spice'), text: '賣價高 1 格' },
    { sign: -1, icon: ship, text: '載香料 +25 G' },
  ],
  'pirate-cove': [
    { sign: 1, icon: role('pirate'), text: '−2（一般 −1）' },
    { sign: -1, icon: role('guard'), text: '部署費 +25 G' },
  ],
  lumber: [
    { sign: 1, icon: ship, text: '可裝貨量 +1' },
    { sign: -1, icon: ship, text: '每艘船 +25 G' },
  ],
  mine: [
    { sign: 1, icon: good('iron'), text: '每回合 +1' },
    { sign: -1, icon: good('wood'), text: '只在第 1、4 回合' },
  ],
  'smuggler-port': [
    { sign: 1, icon: good('arms'), text: '每回合 +1' },
    { sign: 1, icon: ship, text: '幽靈號船費 0' },
    { sign: -1, icon: good('arms'), text: UNCOVERABLE_ARMS },
    { sign: -1, icon: role('guard'), text: '部署費 +50 G' },
  ],
  'free-port': [
    { sign: 1, icon: ship, text: '孤注號船費 0' },
    { sign: -1, icon: ship, text: '可裝貨量 −1' },
  ],
  fortress: [
    { sign: 1, icon: role('guard'), text: '+2（一般 +1）・冷卻 1' },
    { sign: -1, icon: role('pirate'), text: '部署費 +25 G' },
  ],
  lighthouse: [
    { sign: 1, icon: ship, text: '出航 +1' },
    { sign: 1, icon: role('customs'), text: '海關免費' },
    { sign: -1, icon: ship, text: '最終值最大 5' },
  ],
};

/** The glance items under `rules`: the V0.8 prototype (rules.v08.islands, not rules) changes the free port and the lighthouse. */
export function islandGlance(rules: Rules, island: IslandId): readonly GlanceItem[] {
  const { freePortFeePercent, ownShipMinRaw, capBonusOnly } = rules.v08.islands;
  if (island === 'free-port' && freePortFeePercent > 0) {
    return [{ sign: 1, icon: ship, text: freePortFeePercent === 50 ? '所有船費減半' : `船費只付 ${freePortFeePercent}%` }];
  }
  if (island === 'mine' && eventsOn(rules)) {
    // The event deck runs up to v08.events.maxRounds, so the wood rounds go on past round 4 (labels.ts islandText).
    const rounds = Array.from({ length: rules.v08.events.maxRounds }, (_, i) => i + 1).filter((r) => producedFor(rules, 'mine', r).wood > 0);
    const gap = rounds.length > 1 ? rounds[1]! - rounds[0]! : 0;
    const even = gap > 0 && rounds.every((r, i) => i === 0 || r - rounds[i - 1]! === gap);
    return ISLAND_GLANCE.mine.map((item) => (item.sign === -1 ? { ...item, text: even ? `每 ${gap} 回合一次` : `只在第 ${rounds.join('、')} 回合` } : item));
  }
  if (island === 'lighthouse' && capBonusOnly === 1) {
    // V0.8 (2026-11-29): the +1 only tops up to the cap, and nothing else is capped (labels.ts islandText).
    const cap = rules.islands.traits.lighthouse.ownShipFinalCap;
    return ISLAND_GLANCE.lighthouse.filter((item) => item.sign === 1).map((item, i) => (i === 0 ? { ...item, text: `出航 +1（骰 ${ownShipMinRaw} 以上，最多到 ${cap}）` } : item));
  }
  if (island === 'lighthouse' && ownShipMinRaw > 0) {
    return ISLAND_GLANCE.lighthouse.map((item, i) => (i === 0 ? { ...item, text: `出航 +1（骰 ${ownShipMinRaw} 以上）` } : item));
  }
  if (island === 'smuggler-port' && rules.islands.traits['smuggler-port'].armsUncoverable !== 1) {
    // V0.8 (2026-11-29): its arms can be covered, so that drawback goes (labels.ts islandText).
    return ISLAND_GLANCE['smuggler-port'].filter((item) => item.text !== UNCOVERABLE_ARMS);
  }
  return ISLAND_GLANCE[island];
}
