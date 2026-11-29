import { RULES_CURRENT, eventsOn, priceAt, producedFor, type BuildingId, type CashReason, type GoodId, type IslandId, type RoleId, type Rules, type ShipTypeId, type VoyageEventId } from '../v07/game';

// Names and short texts below restate docs/game-design.md (V0.8): §6.1, §9.4, §10, §11.2, §12. BUILDING_* are the
// old V0.7 buildings (RULES_BUILDINGS); the V0.8 buildings and ship skills are in table/v08Text.ts.
// Do not add rules here; change the design document first.

/** The market island at the middle of the table (§1), where every ship sails to sell (§7). */
export const MARKET_ISLAND_LABEL = '巴扎港';
export const MARKET_ISLAND_TEXT = '所有船都到這裡賣貨。到港的貨比需求少就漲價，多了就跌價。';

export const GOOD_LABELS: Readonly<Record<GoodId, string>> = { wood: '木材', iron: '鐵礦', spice: '香料', arms: '軍火' };

export const ROLE_LABELS: Readonly<Record<RoleId, string>> = {
  customs: '海關',
  guard: '護衛',
  pirate: '海盜',
  smuggler: '走私商人',
  diplomat: '外交官',
};

/** §9.4, one line per role. */
export const ROLE_TEXT: Readonly<Record<RoleId, string>> = {
  customs: '指名別人船上的一種貨，那種貨到港的收入歸海關；也抓走私商人。',
  guard: '守自己的船，這艘船 +1。',
  pirate: '鎖定一艘船，讓它 −1。船沉了，或最終值 1、2 勉強到港，海盜分走一部分。',
  smuggler: '搭別人的船夾帶私貨，平安到港又沒有海關，就抽走船東一筆錢。派在自己船上是掩護，擋海關沒收和軍火查緝。',
  diplomat: '守自己的船，猜誰會派哪個角色來。猜中就作廢它，還向對手拿錢；猜錯退一半部署費。',
};

export const BUILDING_LABELS: Readonly<Record<BuildingId, string>> = {
  shipyard: '造船廠',
  insurance: '航運保險',
  salvage: '打撈公司',
  exchange: '貿易交易所',
};

/** §10.2 */
export const BUILDING_TEXT: Readonly<Record<BuildingId, string>> = {
  shipyard: '每回合可裝貨量 +1。',
  insurance: `自己的船沉沒時，銀行付 ${RULES_CURRENT.buildings.insurance.payout} G 給你。`,
  salvage: `別人的船沉沒時，撈到該船上數量最多的貨 ${RULES_CURRENT.buildings.salvage.unitsPerShip} 單位（每回合最多 ${RULES_CURRENT.buildings.salvage.maxPerRound} 艘）。`,
  exchange: '別人的貨每抵達 1 單位拿 15 G 佣金，每回合最多計 4 單位。',
};

/** §9.6: what being wanted means, for the hover on the wanted mark. */
export const wantedText = (lootBonus: number): string => `通緝中：現金最多的人。海盜從他的船上拿到錢時，銀行再多給海盜 ${lootBonus} G`;

/** How the final standing is counted (§13); also what the rules panel says under 計分. */
export const WEALTH_RULE_TEXT = '總財富 ＝ 現金；倉庫裡的材料、海上的貨、船技能與建築都不計分。同分並列。';

export const ISLAND_LABELS: Readonly<Record<IslandId, string>> = {
  'spice-isles': '香料群島',
  'pirate-cove': '海盜灣',
  lumber: '船塢島',
  mine: '礦山島',
  'smuggler-port': '走私港',
  'free-port': '自由港',
  fortress: '要塞島',
  lighthouse: '燈塔島',
};

/** §11.2 */
export const ISLAND_TEXT: Readonly<Record<IslandId, { readonly pro: string; readonly con: string }>> = {
  'spice-isles': { pro: '香料不會壞；每回合多產 1 香料；自己船上的香料賣價高 1 格（25 G）', con: '船上有香料時，這艘船的船費 +25 G（每艘一次）' },
  'pirate-cove': { pro: '自己部署的海盜 −2（一般 −1）', con: '部署護衛 +25 G' },
  lumber: { pro: '自己的船可裝貨量 +1', con: '自己每艘船出航另付 25 G 港口稅' },
  mine: { pro: '鐵礦每回合多產 1', con: '木材只在第 1、4 回合生產' },
  'smuggler-port': { pro: '軍火每回合多產 1；幽靈號船費 0', con: '自己的軍火不能被走私商人掩護（海關指名軍火仍會沒收）；部署護衛 +50 G' },
  'free-port': { pro: '孤注號船費 0（冷卻照舊）', con: '可裝貨量 −1' },
  fortress: { pro: '自己部署的護衛 +2（一般 +1）；護衛只冷卻 1 回合', con: '部署海盜 +25 G' },
  lighthouse: { pro: '自己的船出航 +1；海關免部署費', con: '自己的船最終值最大 5（拿不到 100%）' },
};

/**
 * An island's lines under `rules`: ISLAND_TEXT is V0.7.1 (§11.2 before 2026-11-23); the two islands V0.8 changes
 * (rules.v08.islands) get their V0.8 lines, worded from the rules' own numbers.
 */
export function islandText(rules: Rules, island: IslandId): { readonly pro: string; readonly con: string } {
  const { freePortFeePercent, ownShipMinRaw, capBonusOnly } = rules.v08.islands;
  if (island === 'free-port' && freePortFeePercent > 0) {
    return { pro: freePortFeePercent === 50 ? '所有船的船費減半' : `所有船的船費只付 ${freePortFeePercent}%`, con: '沒有缺點' };
  }
  if (island === 'mine' && eventsOn(rules)) {
    // The event deck (V0.8) runs up to v08.events.maxRounds, so the wood rounds go on past round 4.
    const rounds = Array.from({ length: rules.v08.events.maxRounds }, (_, i) => i + 1).filter((r) => producedFor(rules, 'mine', r).wood > 0);
    return { ...ISLAND_TEXT.mine, con: `木材只在第 ${rounds.join('、')} 回合生產` };
  }
  if (island === 'lighthouse' && capBonusOnly === 1) {
    // V0.8 (2026-11-29): the island's cap only holds back its own +1, so the lighthouse has no drawback left.
    const t = rules.islands.traits.lighthouse;
    return { pro: `自己的船骰 ${ownShipMinRaw} 以上時 +${t.ownShipModifier}，最多補到 ${t.ownShipFinalCap}；海關免部署費`, con: '沒有缺點' };
  }
  if (island === 'lighthouse' && ownShipMinRaw > 0) {
    return { pro: `自己的船出航 +1（原始骰要 ${ownShipMinRaw} 以上，骰到更小照樣會沉）；海關免部署費`, con: '自己的船最終值最大 5（海嘯號也一樣）' };
  }
  if (island === 'smuggler-port' && rules.islands.traits['smuggler-port'].armsUncoverable !== 1) {
    // V0.8 (2026-11-29): the smuggler port's arms can be covered like anyone's; only the guard's fee is left.
    return { ...ISLAND_TEXT['smuggler-port'], con: `部署護衛 +${rules.islands.traits['smuggler-port'].feeDelta.guard} G` };
  }
  return ISLAND_TEXT[island];
}

export const VOYAGE_EVENT_LABELS: Readonly<Record<VoyageEventId, string>> = {
  tailwind: '順風',
  storm: '暴風雨',
  'sea-fog': '海霧',
  'moonless-night': '月黑風高',
  'black-market-rush': '黑市熱絡',
  'calm-seas': '風平浪靜',
};

/** §12 */
export const VOYAGE_EVENT_TEXT: Readonly<Record<VoyageEventId, string>> = {
  tailwind: '所有船 +1。',
  storm: '所有船 −1。',
  'sea-fog': '被海盜鎖定的船 +1。',
  'moonless-night': '被護衛鎖定的船 −1。',
  'black-market-rush': '走私商人的私貨價值提高為 150 G。',
  'calm-seas': '無效果。',
};

/** Experiment (docs/proposals/2026-11-ship-bays.md, not a decided rule): the five ship types. */
export const SHIP_TYPE_LABELS: Readonly<Record<ShipTypeId, string>> = { standard: '信天翁號', gambler: '孤注號', freighter: '巨鯨號', hidden: '幽靈號', breaker: '海嘯號' };

/** What sets a ship type apart besides its curve; null when nothing does. */
export const SHIP_TYPE_TEXT: Readonly<Record<ShipTypeId, string | null>> = {
  standard: null,
  gambler: null,
  freighter: '載量 +2；這回合出發，下回合才抵達並結算。',
  hidden: '海關指名這艘船的貨無效。',
  breaker: '最終值不封頂，修正加得越多賺越多。',
};

export const CASH_REASON_LABELS: Readonly<Record<CashReason, string>> = {
  build: '蓋建築',
  'ship-cost': '出航成本',
  sale: '賣貨收入',
  'role-fee': '部署費',
  smuggling: '走私抽成',
  'smuggling-fine': '走私罰款',
  'smuggling-confiscated': '抓到走私（私貨價值）',
  'smuggling-seized': '搶走私貨',
  'goods-confiscated': '海關沒收',
  'pirate-loot': '海盜戰利品',
  insurance: '航運保險理賠',
  'exchange-commission': '交易所佣金',
  'diplomat-take': '外交官猜中（向對手拿錢）',
  'diplomat-refund': '外交官猜錯（退還部署費）',
  // V0.8 simulation prototype only (never in the live rules).
  'salvage-sale': '拾荒（賣出撈到的貨）',
  'pirate-toll': '海盜部署費（軍械庫）',
  'armory-refund': '軍械庫從海盜手上搶回',
  'armory-fine': '海盜被軍械庫擊退（賠錢）',
  'tradehouse-buyout': '商行收購剩貨',
};

/** A good's price-track cell to G per unit: the display of §7.1 (each good has its own track). */
export const stepLabel = (good: GoodId, step: number): string => String(priceAt(RULES_CURRENT, good, step));
