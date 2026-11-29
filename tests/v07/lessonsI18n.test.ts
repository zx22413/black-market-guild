import { afterEach, describe, expect, it, vi } from 'vitest';
import { lessonsEn } from '../../src/i18n/en/lessons';
import { lessonsZh } from '../../src/i18n/zh/lessons';

const CJK = /[　-〿一-鿿＀-￯]/;

afterEach(async () => {
  vi.resetModules();
  const { i18n } = await import('../../src/i18n');
  i18n.setLocale('zh-Hant');
});

async function load(locale: 'zh-Hant' | 'en') {
  vi.resetModules();
  const { i18n } = await import('../../src/i18n');
  i18n.setLocale(locale);
  const mod = await import('../../src/v07/tutorial');
  return [mod.BASICS, mod.GROWTH, mod.TIDE, mod.ISLANDS] as const;
}

interface Scripted {
  readonly title: string;
  readonly summary: string;
  readonly coach: readonly { readonly title: string; readonly lines: readonly string[]; readonly todo?: string }[];
}
const textsOf = (scripts: readonly Scripted[]): string[] =>
  scripts.flatMap((s) => [s.title, s.summary, ...s.coach.flatMap((c) => [c.title, ...c.lines, ...(c.todo === undefined ? [] : [c.todo])])]);

describe('lessons catalogs', () => {
  it('keys all start with lessons. and English has no Chinese', () => {
    for (const key of Object.keys(lessonsZh)) expect(key.startsWith('lessons.'), key).toBe(true);
    for (const [key, text] of Object.entries(lessonsEn)) expect(CJK.test(text ?? ''), key).toBe(false);
  });
});

describe('the four lessons in English', () => {
  it('has no Chinese, raw keys or leftover placeholders', async () => {
    const texts = textsOf(await load('en'));
    expect(texts.length).toBeGreaterThan(60);
    for (const text of texts) {
      expect(CJK.test(text), text).toBe(false);
      expect(text.includes('lessons.'), text).toBe(false);
      expect(/\{\w+\}/.test(text), text).toBe(false);
      expect(text.trim().length, text).toBeGreaterThan(0);
    }
  });

  it('reads the buttons as the UI names them', async () => {
    const [basics, growth] = await load('en');
    expect(basics.coach[3]?.todo).toBe('Pick the Albatross, press Load Cargo, load 1 Wood and 1 Spice, then Submit.');
    expect(growth.coach[3]?.todo).toMatch(/\(\d+ \w+(, \d+ \w+)*\)/);
  });
});

describe('the four lessons in Chinese', () => {
  it('is unchanged', async () => {
    const [basics, growth, tide, islands] = await load('zh-Hant');
    expect(basics.title).toBe('基礎：出航、買賣與選船');
    expect(basics.coach[3]?.todo).toBe('選信天翁號，按「裝貨」，裝 1 木材、1 香料，然後提交。');
    expect(basics.coach[0]?.lines[1]).toBe('這場教學打 3 回合。');
    expect(growth.coach[0]?.title).toBe('材料不只能賣');
    expect(growth.coach[3]?.todo).toMatch(/^選孤注號，在說明卡按「開啟」技能（\d+ \S+(、\d+ \S+)*），裝 1 木材/);
    expect(tide.coach[0]?.title).toBe('暗潮候選');
    expect(islands.coach[0]?.title).toBe('抽 2 選 1');
  });
});
