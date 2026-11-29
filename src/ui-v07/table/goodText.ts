import { joinList, t } from '../../i18n';
import { GOODS, eventsOn, priceAt, producedFor, type GoodId, type Rules } from '../../v07/game';
import { GOOD_LABELS } from '../labels';

// What each good is for and how it behaves (docs/game-design.md §6.1–§6.3, §7.3), for the
// rules panel and the goods icons' tips. The numbers come from the rules, so the words never drift
// from the engine; the rest only restates the design document.

/** What a good can be used for (§6.1): only selling, unless the rules spend it on ship skills or buildings (V0.8). */
function useOf(good: GoodId, rules: Rules): string {
  const v = rules.v08;
  const spent = [
    v.skills === 1 && v.costs.open[good] > 0 ? t('shared.good.useSkill') : '',
    v.buildings === 1 && Object.values(v.costs.build).some((cost) => cost[good] > 0) ? t('shared.good.useBuild') : '',
  ].filter(Boolean);
  return spent.length === 0 ? t('shared.good.sellOnly') : t('shared.good.sellOr', { uses: joinList(spent) });
}

/** What sets a good apart (§6.1, §6.3); none but the spice (customs name any good, so arms are no longer singled out). */
const traitOfGood = (good: GoodId): string | null => (good === 'spice' ? t('shared.good.spiceTrait') : null);

/** V0.8 (§7.4, §10): what else applies to arms, from the rules; '' when nothing does. */
function armsExtra(rules: Rules): string {
  const v = rules.v08;
  return [
    v.inspection.enabled === 1
      ? t('shared.good.armsInspect', { exception: rules.islands.traits['smuggler-port'].armsUncoverable === 1 ? t('shared.good.armsInspectException') : '' })
      : '',
    v.buildings === 1 && v.armory.armedBonus > 0 ? t('shared.good.armsArmed', { bonus: v.armory.armedBonus }) : '',
  ]
    .filter(Boolean)
    .join(t('shared.gap'));
}

/** The rounds an ordinary island makes this good, in words (§6.2): 「每回合」 or 「第 1、3、5 回合」. */
export function productionRounds(good: GoodId, rules: Rules): string {
  // With the event deck (V0.8) the match can run to v08.events.maxRounds.
  const last = eventsOn(rules) ? rules.v08.events.maxRounds : rules.rounds;
  const rounds = Array.from({ length: last }, (_, i) => i + 1).filter((r) => producedFor(rules, null, r)[good] > 0);
  return rounds.length === last ? t('shared.good.roundsEvery') : t('shared.good.roundsList', { rounds: joinList(rounds.map(String)) });
}

/** One good's description: use, production, how its price moves, and what sets it apart. */
export function goodDetail(good: GoodId, rules: Rules): string {
  const made = rules.production[good];
  const moves = rules.price.volatility[good];
  const track = rules.price.tracks[good];
  const lines = [
    useOf(good, rules),
    t('shared.good.made', { rounds: productionRounds(good, rules), count: made }),
    t('shared.good.price', { low: priceAt(rules, good, 0), high: priceAt(rules, good, rules.price.steps - 1), step: track.step, start: priceAt(rules, good, track.start), count: moves }),
  ];
  const trait = good === 'arms' ? armsExtra(rules) || null : traitOfGood(good);
  const body = lines.join(t('shared.gap'));
  return trait ? `${body}\n${trait}` : body;
}

/** How the black market prices every good (§7.1, §7.3), for the top of the goods list. */
export function marketRule(rules: Rules): string {
  const arrived = rules.v08.crates === 1 ? t('shared.market.ruleArrived') : '';
  return t('shared.market.rule', { steps: rules.price.steps, spreads: priceSpreads(rules), arrived });
}

/** The goods grouped by the price range of their tracks: 「木材、鐵礦、香料 75～225 G，軍火 95～305 G」. */
export function priceSpreads(rules: Rules): string {
  const range = (g: GoodId) => t('shared.priceSpan', { low: priceAt(rules, g, 0), high: priceAt(rules, g, rules.price.steps - 1) });
  const groups = new Map<string, GoodId[]>();
  for (const g of GOODS) groups.set(range(g), [...(groups.get(range(g)) ?? []), g]);
  return [...groups].map(([r, goods]) => `${joinList(goods.map((g) => GOOD_LABELS[g]))} ${r}`).join(t('shared.spreads.sep'));
}
