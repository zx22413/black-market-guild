import { joinList, t } from '../../i18n';
import { crateTerms, cratesOn, shipFinalCap, shipIncomePercent, type Rules, type ShipTypeId } from '../../v07/game';
import { SHIP_TYPE_TEXT } from '../labels';

// What the rules book says about ships (docs/game-design.md §8, §8.1; V0.8 crate tables). Built from the rule numbers,
// so the words never drift from the engine; the one-line specials are in labels.ts.

/** How a round of ship choosing works (§8), for the top of the ships chapter. */
export function shipRuleIntro(rules: Rules): string {
  if (cratesOn(rules)) {
    return t('shared.ship.introCrates', { capacity: rules.capacity.base });
  }
  return t('shared.ship.introUnits', { capacity: rules.capacity.base });
}

/** The curve in words: 「1→沉、2→30%、…、6→100%」; an uncapped ship's last entry reads 「9 以上→300%」. */
export function curveText(rules: Rules, type: ShipTypeId): string {
  if (cratesOn(rules)) return crateText(rules, type);
  const { dieMin, dieMax } = rules.sailing;
  const uncapped = shipFinalCap(rules, type) > dieMax;
  const top = uncapped ? Math.max(...Object.keys(rules.ships.types[type].curve).map(Number)) : dieMax;
  const parts = Array.from({ length: top - dieMin + 1 }, (_, i) => {
    const final = dieMin + i;
    const percent = shipIncomePercent(rules, type, final);
    const label = uncapped && final === top ? t('shared.curve.orMore', { final }) : `${final}`;
    return `${label}→${percent === 0 ? t('shared.curve.sinks') : `${percent}%`}`;
  });
  return joinList(parts);
}

const PLAIN = { raised: false, level: 0, facility: null, island: null } as const;

/** One final value of the crate table in words: 沉, 全到, 掉 N, with a multiplier other than ×1 after it. */
function crateCell(rules: Rules, type: ShipTypeId, final: number): string {
  const terms = crateTerms(rules, type, final, PLAIN);
  if (terms.sinks) return t('shared.crate.sunk');
  const kept = terms.lose === 0 ? t('shared.crate.all') : t('shared.crate.lose', { lose: terms.lose });
  return terms.percent === 100 ? kept : `${kept} ×${terms.percent / 100}`;
}

/**
 * V0.8 (§8.1): the crate table in words, equal neighbours joined: 「1→沉、2～3→掉 2、4～5→掉 1、6→全到」; an
 * uncapped ship goes on to its last listed multiplier, which reads 「9 以上」.
 */
export function crateText(rules: Rules, type: ShipTypeId): string {
  const { dieMin, dieMax } = rules.sailing;
  const uncapped = shipFinalCap(rules, type) > dieMax;
  const top = uncapped ? Math.max(dieMax, ...Object.keys(rules.v08.tables[type].multiplier).map(Number)) : dieMax;
  const runs: { from: number; to: number; cell: string }[] = [];
  for (let final = dieMin; final <= top; final++) {
    const cell = crateCell(rules, type, final);
    const last = runs.at(-1);
    if (last && last.cell === cell && final <= dieMax) runs[runs.length - 1] = { ...last, to: final };
    else runs.push({ from: final, to: final, cell });
  }
  const text = (r: { from: number; to: number; cell: string }): string => {
    const label = uncapped && r.to === top ? t('shared.curve.orMore', { final: r.from }) : r.from === r.to ? `${r.from}` : t('shared.range', { from: r.from, to: r.to });
    return `${label}→${r.cell}`;
  };
  return joinList(runs.map(text));
}

/** One ship type's description: fee, capacity, rest time, its curve and what sets it apart. */
export function shipDetail(type: ShipTypeId, rules: Rules): string {
  const ship = rules.ships.types[type];
  const special = SHIP_TYPE_TEXT[type] ?? '';
  const basics = [
    ship.fee === 0 ? t('shared.ship.feeFree') : t('shared.ship.fee', { fee: ship.fee }),
    ship.capacity > 0 && !special.includes(t('shared.ship.capacityWord')) ? t('shared.ship.capacity', { capacity: ship.capacity }) : '',
    ship.cooldown > 0 ? t('shared.ship.cooldown', { count: ship.cooldown }) : '',
    special,
  ]
    .filter(Boolean)
    .join(t('shared.gap'));
  const table = cratesOn(rules) ? t('shared.ship.lossTable', { table: crateText(rules, type) }) : t('shared.ship.valueTable', { table: curveText(rules, type) });
  return `${basics}\n${table}`;
}
