import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { investEn } from '../../src/i18n/en/invest';
import { investZh } from '../../src/i18n/zh/invest';
import { crateRowText } from '../../src/ui-v07/table3d/ShipPicker';

const CJK = /[　-〿一-鿿＀-￯]/;

afterEach(() => i18n.setLocale('zh-Hant'));

describe('invest area catalogs', () => {
  it('English has no Chinese characters', () => {
    for (const [key, text] of Object.entries(investEn)) expect(CJK.test(text ?? ''), key).toBe(false);
  });

  it('every invest key used in table3d exists', () => {
    const sources = import.meta.glob('../../src/ui-v07/table3d/*.{ts,tsx}', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;
    const used = new Set<string>();
    for (const source of Object.values(sources)) {
      for (const m of source.matchAll(/'(invest\.[A-Za-z0-9_.]+)'/g)) used.add(m[1] ?? '');
    }
    const known = new Set(Object.keys(investZh));
    // `invest.skill.state` is a labels() prefix (open / opening / closed).
    const missing = [...used].filter((k) => !known.has(k) && !Object.keys(investZh).some((z) => z.startsWith(`${k}.`)));
    expect(missing).toEqual([]);
  });
});

describe('crateRowText', () => {
  it('keeps the Chinese output', () => {
    expect(crateRowText({ sinks: true, lose: null, percent: 0 })).toBe('沉');
    expect(crateRowText({ sinks: false, lose: 0, percent: 100 })).toBe('全到');
    expect(crateRowText({ sinks: false, lose: 2, percent: 200 })).toBe('掉 2 ×2');
  });

  it('reads in English without Chinese or raw keys', () => {
    i18n.setLocale('en');
    const out = [
      crateRowText({ sinks: true, lose: null, percent: 0 }),
      crateRowText({ sinks: false, lose: 0, percent: 100 }),
      crateRowText({ sinks: false, lose: 2, percent: 200 }),
    ];
    for (const text of out) {
      expect(CJK.test(text)).toBe(false);
      expect(text).not.toMatch(/invest\.|\{\w+\}/);
    }
    expect(out[2]).toBe('Lose 2 ×2');
  });

  it('plural messages pick the English form', () => {
    i18n.setLocale('en');
    expect(i18n.t('invest.ship.loseCrates', { count: 1 })).toBe('lose 1 crate');
    expect(i18n.t('invest.ship.loseCrates', { count: 3 })).toBe('lose 3 crates');
  });
});
