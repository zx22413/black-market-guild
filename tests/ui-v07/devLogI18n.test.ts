import { afterAll, describe, expect, it, vi } from 'vitest';

// The dev log reads its text when the module loads, so load it again with the language already chosen.

const CJK = /[　-〿一-鿿＀-￯]/;

async function devLogIn(locale: 'zh-Hant' | 'en') {
  vi.resetModules();
  const { i18n } = await import('../../src/i18n');
  i18n.setLocale(locale);
  return (await import('../../src/ui-v07/devlog/entries')).DEV_LOG;
}

afterAll(() => vi.resetModules());

describe('the dev log in two languages', () => {
  it('keeps the Chinese text', async () => {
    const log = await devLogIn('zh-Hant');
    expect(log[0]?.title).toBe('暗潮來襲：掉貨、成長與押注');
    expect(log[0]?.sections[0]?.title).toBe('件數制：一眼看出好壞');
    expect(log[2]?.sections[2]?.items[2]).toBe('線上每個決定限時 1、2 或 5 分鐘；斷線或連續逾時由電腦託管，隨時可以接回。');
  });

  it('reads in English with no Chinese, no raw key and the same shape', async () => {
    const zh = await devLogIn('zh-Hant');
    const en = await devLogIn('en');
    expect(en.map((e) => [e.version, e.date, e.sections.map((s) => s.items.length)])).toEqual(zh.map((e) => [e.version, e.date, e.sections.map((s) => s.items.length)]));
    for (const entry of en) {
      for (const text of [entry.title, entry.summary, ...entry.sections.flatMap((s) => [s.title, ...s.items])]) {
        expect(text, text).not.toMatch(CJK);
        expect(text, text).not.toMatch(/^devlog\./);
        expect(text.trim()).not.toBe('');
      }
    }
  });
});
