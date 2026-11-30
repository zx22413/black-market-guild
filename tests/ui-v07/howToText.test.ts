import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { RULES_CURRENT } from '../../src/v07/game';
import { howToEntries } from '../../src/ui-v07/table/howToText';

const CJK = /[㐀-鿿]/;
const texts = () => howToEntries(RULES_CURRENT).flatMap((e) => [e.title, e.text]);

afterEach(() => i18n.setLocale('zh-Hant'));

describe('the how-to page of the rules book', () => {
  it('tells a match in time order, ending on the win line and the tips', () => {
    expect(howToEntries(RULES_CURRENT).map((e) => e.id)).toEqual(['goal', 'start', 'round', 'step1', 'step2', 'step3', 'step4', 'step5', 'middle', 'win', 'tips']);
  });

  it('takes its numbers from the rules', () => {
    const e = RULES_CURRENT.v08.events;
    const byId = Object.fromEntries(howToEntries(RULES_CURRENT).map((x) => [x.id, x.text]));
    expect(byId.start).toContain(`${RULES_CURRENT.startingCash} G`);
    expect(byId.step3).toContain(`${RULES_CURRENT.roles.cooldown} 回合`);
    expect(byId.middle).toContain(`第 ${e.firstAdvanceFrom}～${e.firstAdvanceTo} 回合`);
    expect(byId.middle).toContain(`第 ${e.secondAdvanceFrom}～${e.secondAdvanceTo} 回合`);
    expect(byId.middle).toContain(`${e.warehouseLossPercent}%`);
  });

  it('leaves no placeholder in Chinese', () => {
    expect(texts().filter((s) => /\{\w+\}/.test(s) || /^resolve\./.test(s))).toEqual([]);
  });

  it('leaves no Chinese, no raw key and no placeholder in English', () => {
    i18n.setLocale('en');
    const all = texts();
    expect(all.length).toBeGreaterThan(10);
    expect(all.filter((s) => CJK.test(s) || /^resolve\./.test(s) || /\{\w+\}/.test(s))).toEqual([]);
  });
});
