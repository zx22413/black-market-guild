import { describe, expect, it } from 'vitest';
import { RULES_V08, type MatchEvent } from '../../src/v07/game';
import { advanceCards, roundLabel, tideStatus, tideShield, tideText } from '../../src/ui-v07/table3d/tideModel';

const events: MatchEvent[] = [
  { type: 'tide-candidates', candidates: ['storm', 'crash'] },
  { type: 'dark-tide-rising', round: 4 },
  { type: 'tide-revealed', round: 4, tide: 'crash' },
];

describe('tide status (V0.8 prototype)', () => {
  it('is empty without tides', () => {
    expect(tideStatus([])).toEqual({ candidates: [], tide: null, risingRound: null, finalRound: null });
  });

  it('keeps the candidates before the tide is picked', () => {
    expect(tideStatus(events.slice(0, 1))).toEqual({ candidates: ['storm', 'crash'], tide: null, risingRound: null, finalRound: null });
  });

  it('knows the picked tide and the last round', () => {
    const status = tideStatus([...events, { type: 'final-round', round: 7, effect: null, demand: { wood: 0, iron: 0, spice: 0, arms: 0 } }]);
    expect(status).toMatchObject({ tide: 'crash', risingRound: 4, finalRound: 7 });
  });

  it("writes each tide's line with the rules' numbers", () => {
    expect(tideText(RULES_V08, 'storm')).toBe('最終值 2～3 的船多掉 1 箱');
    expect(tideText(RULES_V08, 'pirate')).toBe('被海盜鎖定的船就算到港，也被搶走最貴的 1 箱');
    const percent = { ...RULES_V08, v08: { ...RULES_V08.v08, events: { ...RULES_V08.v08.events, tidePirateArrivalCrates: 0 } } };
    expect(tideText(percent, 'pirate')).toBe('被海盜鎖定的船就算到港，也被搶 30%');
    expect(tideText(RULES_V08, 'inspection')).toBe('需求以內的軍火也查扣 1 箱');
    expect(tideText(RULES_V08, 'crash')).toBe('跌價的格數 ×2');
  });

  it('names what stops each tide from the rules: nothing stops the pirate tide since the armory lost its shield', () => {
    expect(tideShield(RULES_V08, 'storm')).toBe('修船廠');
    expect(tideShield(RULES_V08, 'pirate')).toBe('沒有');
    expect(tideShield(RULES_V08, 'crash')).toBe('商行');
    const shielded = { ...RULES_V08, v08: { ...RULES_V08.v08, armory: { ...RULES_V08.v08.armory, immunePirateTide: 1 } } };
    expect(tideShield(shielded, 'pirate')).toBe('軍械庫');
  });
});

describe('round label', () => {
  const none = tideStatus([]);
  it('counts toward the fixed length under the V0.7.1 rules', () => {
    expect(roundLabel(0, 6, none, false)).toBe('選島');
    expect(roundLabel(2, 6, none, false)).toBe('第 2／6 回合');
  });

  it('has no total in an open-ended match, and names the last round', () => {
    expect(roundLabel(2, 10, none, true)).toBe('第 2 回合');
    expect(roundLabel(7, 10, { ...none, finalRound: 7 }, true)).toBe('第 7 回合・最後一回合');
  });
});

describe('the two advance cards under the round label', () => {
  const none = { candidates: [], tide: null, risingRound: null, finalRound: null } as const;
  const e = RULES_V08.v08.events;

  it('are both face down at the start, each with the rounds it can come up in', () => {
    const cards = advanceCards(RULES_V08, none);
    expect(cards.map((c) => c.drawn)).toEqual([false, false]);
    expect(cards[0]!.title).toBe('暗潮將至');
    expect(cards[0]!.line).toBe(`第 ${e.firstAdvanceFrom}～${e.firstAdvanceTo} 回合翻出`);
    expect(cards[1]!.title).toBe('最後的大市集');
    expect(cards[1]!.line).toBe(`第 ${e.secondAdvanceFrom}～${e.secondAdvanceTo} 回合翻出`);
  });

  it('light one by one as they are drawn, and say the round', () => {
    const rising = advanceCards(RULES_V08, { ...none, risingRound: 4 });
    expect(rising.map((c) => c.drawn)).toEqual([true, false]);
    expect(rising[0]!.line).toBe('第 4 回合翻出了');
    const final = advanceCards(RULES_V08, { ...none, risingRound: 4, finalRound: 8 });
    expect(final.map((c) => c.drawn)).toEqual([true, true]);
    expect(final[1]!.line).toBe('第 8 回合翻出了，這是最後一回合');
  });

  it('says one round when a window is a single round (the tutorial)', () => {
    const rules = { ...RULES_V08, v08: { ...RULES_V08.v08, events: { ...e, firstAdvanceFrom: 2, firstAdvanceTo: 2 } } };
    expect(advanceCards(rules, none)[0]!.line).toBe('第 2 回合翻出');
  });
});

