import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import type { DecisionContext } from '../../src/v07/bots';
import { GOODS, ISLAND_IDS, ROLE_IDS, RULES_BUILDINGS, RULES_CURRENT, RULES_V07, SHIP_TYPE_IDS, getLegalActions, getPendingDecisions, getPlayerView, type MatchState } from '../../src/v07/game';
import { clauses } from '../../src/ui-v07/table/clauses';
import { cargoCards } from '../../src/ui-v07/table/cargoCards';
import { blockedReason, deployLabel, deploymentNote, roleCards } from '../../src/ui-v07/table/deployChoice';
import { goodDetail, marketRule, priceSpreads, productionRounds } from '../../src/ui-v07/table/goodText';
import { ISLAND_GLANCE, islandGlance } from '../../src/ui-v07/table/islandGlance';
import { EMPTY_CHOICE, buildOptions, investNotes, investOptions, loadOne, materialCards, submitLabel, investSummary, todoReminders, withShipType } from '../../src/ui-v07/table/investChoice';
import { restockText } from '../../src/ui-v07/table/restock';
import { roleDetail } from '../../src/ui-v07/table/roleText';
import { shipCards, shipEffect } from '../../src/ui-v07/table/shipChoice';
import { crateText, curveText, shipDetail, shipRuleIntro } from '../../src/ui-v07/table/shipText';
import { G, edit, start } from '../v07/game/helpers';

// Every text the shared table helpers can produce reads in English with no Chinese, no raw key and no leftover
// {placeholder}; and Chinese still comes back after switching.

const CJK = /[　-〿一-鿿＀-￯]/;
const KEYLIKE = /(^|\s)shared\.[a-zA-Z0-9.-]+/;

afterEach(() => i18n.setLocale('zh-Hant'));

function contextOf(state: MatchState, playerId = 'p1'): DecisionContext {
  const decision = getPendingDecisions(state).find((d) => d.playerId === playerId)!;
  return { view: getPlayerView(state, playerId), decision, legalActions: getLegalActions(state, playerId) };
}

const RULE_SETS = [RULES_CURRENT, RULES_V07, RULES_BUILDINGS];

function pureTexts(): string[] {
  const out: string[] = [];
  for (const rules of RULE_SETS) {
    for (const island of ISLAND_IDS) out.push(...islandGlance(rules, island).map((i) => i.text));
    for (const good of GOODS) out.push(goodDetail(good, rules), productionRounds(good, rules));
    for (const role of ROLE_IDS) out.push(roleDetail(role, rules));
    out.push(marketRule(rules), priceSpreads(rules), shipRuleIntro(rules));
    for (const ship of SHIP_TYPE_IDS) {
      out.push(shipDetail(ship, rules));
      if (rules.v08.tables?.[ship]) out.push(crateText(rules, ship));
      out.push(curveText(rules, ship));
    }
  }
  for (const items of Object.values(ISLAND_GLANCE)) out.push(...items.map((i) => i.text));
  out.push(restockText(null, 1), restockText(2, 1), restockText(5, 1));
  for (const role of ROLE_IDS) {
    out.push(deploymentNote({ role, namedGood: 'wood', guessRole: 'pirate' }) ?? '');
    for (const good of GOODS) out.push(deployLabel({ role, target: 's1', good, guess: 'guard' }, () => 'p2', (id) => id, 'p1'));
    out.push(deployLabel({ role, target: 's1', good: null, guess: null }, () => 'p1', (id) => id, 'p1'));
    out.push(deployLabel({ role, target: null, good: null, guess: null }, () => 'p1', (id) => id, 'p1'));
  }
  out.push(deployLabel({ role: 'none', target: null, good: null, guess: null }, () => 'p1', (id) => id, 'p1'));
  out.push(...todoReminders({ build: true, cargo: true, facility: true }));
  return out.filter((t) => t !== '');
}

function stateTexts(): string[] {
  const out: string[] = [];
  const state = edit(start(4, RULES_CURRENT, { p1: 'mine' }), 'p1', { cash: 1000, stock: G(3, 3, 3, 3), buildings: [] });
  const context = contextOf(state);
  const options = investOptions(context);
  out.push(...roleCards(context, []).flatMap((c) => (c.reason ? [c.reason] : [])));
  out.push(...buildOptions(context, options).flatMap((b) => (b.reason ? [b.reason] : [])));
  out.push(...materialCards(context).flatMap((c) => (c.reason ? [c.reason] : [])));
  out.push(...shipCards(context).flatMap((c) => (c.reason ? [c.reason] : [])));
  const effect = shipEffect(context);
  out.push(...[effect.conditional, effect.limit].filter((x): x is string => x !== null));
  let choice = withShipType(options, EMPTY_CHOICE, 'standard');
  choice = loadOne(options, choice, 'spice');
  out.push(...investNotes(context, choice).flatMap((n) => [n.text, n.label]));
  out.push(submitLabel(choice, investSummary(context, choice)), submitLabel(EMPTY_CHOICE, investSummary(context, EMPTY_CHOICE)));
  out.push(...cargoCards(context, options, choice, 1, null).flatMap((c) => (c.reason ? [c.reason] : [])));
  out.push(...cargoCards(context, options, EMPTY_CHOICE, 1, null).flatMap((c) => (c.reason ? [c.reason] : [])));
  for (const role of ROLE_IDS) out.push(blockedReason(context, [], { role, target: null, good: null, guess: null }, 's1') ?? '');
  return out.filter((t) => t !== '');
}

describe('shared table texts in English', () => {
  it('leave no Chinese, raw key or placeholder', () => {
    i18n.setLocale('en');
    const all = [...pureTexts(), ...stateTexts()];
    expect(all.length).toBeGreaterThan(150);
    expect(all.filter((t) => CJK.test(t) || KEYLIKE.test(t) || /\{\w+\}/.test(t))).toEqual([]);
  });

  it('use the glossary words and plural forms', () => {
    i18n.setLocale('en');
    expect(roleDetail('customs', RULES_CURRENT)).toContain('Customs');
    expect(islandGlance(RULES_CURRENT, 'pirate-cove').map((i) => i.text)).toContain('Role fee +25 G');
    expect(restockText(2, 1)).toBe('Produced next round (round 2).');
  });

  it('splits English clauses at "; " but not inside brackets', () => {
    expect(clauses('Spice never spoils; +1 produced (up to 5; once); Cover')).toEqual(['Spice never spoils', '+1 produced (up to 5; once)', 'Cover']);
    expect(clauses('a;b')).toEqual(['a;b']);
  });
});

describe('shared table texts after switching back to Chinese', () => {
  it('read Chinese again', () => {
    i18n.setLocale('en');
    const en = islandGlance(RULES_CURRENT, 'lumber')[0]!.text;
    i18n.setLocale('zh-Hant');
    expect(en).toBe('Capacity +1');
    expect(islandGlance(RULES_CURRENT, 'lumber')[0]!.text).toBe('可裝貨量 +1');
    expect(restockText(null, 1)).toBe('之後不再生產。');
  });
});
