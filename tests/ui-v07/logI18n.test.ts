import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { eventLine, goodsText } from '../../src/ui-v07/log';
import type { MatchEvent } from '../../src/v07/game';

const ctx = { nameOf: (id: string) => `P${id}`, shipOf: (id: string) => `ship${id}` };
const CJK = /[　-〿一-鿿＀-￯]/;

afterEach(() => i18n.setLocale('zh-Hant'));

describe('the match log', () => {
  it('keeps the Chinese lines', () => {
    expect(goodsText({ wood: 2, iron: 1, spice: 0, arms: 0 })).toBe('2 木材、1 鐵礦');
    expect(eventLine({ type: 'round-started', round: 3 } as MatchEvent, ctx)).toBe('── 第 3 回合 ──');
    expect(eventLine({ type: 'match-ended' } as MatchEvent, ctx)).toBe('對局結束');
  });

  it('reads in English with no Chinese and no raw key', () => {
    i18n.setLocale('en');
    const lines = [
      goodsText({ wood: 2, iron: 1, spice: 0, arms: 0 }),
      goodsText({ wood: 0, iron: 0, spice: 0, arms: 0 }),
      eventLine({ type: 'round-started', round: 3 } as MatchEvent, ctx),
      eventLine({ type: 'match-ended' } as MatchEvent, ctx),
      eventLine({ type: 'ships-launched', ships: [] } as unknown as MatchEvent, ctx),
      eventLine({ type: 'goods-confiscated', shipId: '1', units: 2, good: 'arms' } as unknown as MatchEvent, ctx),
      eventLine({ type: 'smuggling-settled', shipId: '1', result: 'caught' } as unknown as MatchEvent, ctx),
      eventLine({ type: 'cash-changed', playerId: '1', amount: -50, reason: 'role-fee' } as unknown as MatchEvent, ctx),
    ];
    expect(lines).toEqual(['2 Wood, 1 Iron', '—', '── Round 3 ──', 'Match over', 'No one sailed this round', 'shipP1'.replace('P1', '1') + ': Customs seized 2 Arms', 'ship1 smuggling: caught', 'P1 -50 G (Role fee)']);
    for (const line of lines) expect(line).not.toMatch(CJK);
  });
});
