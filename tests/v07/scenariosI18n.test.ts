import { afterEach, describe, expect, it, vi } from 'vitest';
import { scenariosEn } from '../../src/i18n/en/scenarios';
import { scenariosZh } from '../../src/i18n/zh/scenarios';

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
  const seats = await import('../../src/v07/tutorial/seats');
  return { ...mod, SEATS: seats.SEATS };
}

const textsOf = (scripts: readonly { id: string; title: string; summary: string; coach: readonly { title: string; lines: readonly string[]; todo?: string }[] }[]): string[] =>
  scripts.flatMap((s) => [s.title, s.summary, ...s.coach.flatMap((c) => [c.title, ...c.lines, ...(c.todo === undefined ? [] : [c.todo])])]);

describe('scenarios catalogs', () => {
  it('keys all start with scenarios. and English has no Chinese', () => {
    for (const key of Object.keys(scenariosZh)) expect(key.startsWith('scenarios.')).toBe(true);
    for (const [key, text] of Object.entries(scenariosEn)) expect(CJK.test(text ?? ''), key).toBe(false);
  });
});

describe('role scenarios in English', () => {
  it('has no Chinese, raw keys or leftover placeholders', async () => {
    const { ROLE_SCENARIOS, SEATS } = await load('en');
    const texts = [...textsOf(ROLE_SCENARIOS), ...SEATS.map((s) => s.name)];
    expect(texts.length).toBeGreaterThan(50);
    for (const text of texts) {
      expect(CJK.test(text), text).toBe(false);
      expect(text.includes('scenarios.'), text).toBe(false);
      expect(/\{\w+\}/.test(text), text).toBe(false);
    }
  });

  it('names the guilds like the menu and the roles like the UI', async () => {
    const { ROLE_SCENARIOS, SEATS } = await load('en');
    expect(SEATS.map((s) => s.name)).toEqual(['You', 'Vander & Co.', 'Black Tide Guild', 'Golden Anchor Guild']);
    expect(ROLE_SCENARIOS[0]?.title).toBe('Guard');
    const cover = ROLE_SCENARIOS.find((s) => s.id === 'cover');
    expect(cover?.coach.some((c) => c.title === 'Cover' && c.todo === 'Send the Smuggler to your own ship.')).toBe(true);
  });
});

describe('role scenarios in Chinese', () => {
  it('keeps the seat names and the text', async () => {
    const { ROLE_SCENARIOS, SEATS } = await load('zh-Hant');
    expect(SEATS.map((s) => s.name)).toEqual(['你', '凡德商行', '黑潮會', '金錨公會']);
    const guard = ROLE_SCENARIOS[0]!;
    expect(guard.title).toBe('護衛');
    expect(guard.summary).toBe('守住自己的船：骰值 +1。');
    expect(guard.coach[1]?.lines[1]).toBe('派角色要付部署費，派過要休息 2 回合。');
    const diplomat = ROLE_SCENARIOS.find((s) => s.id === 'diplomat')!;
    expect(diplomat.coach[2]?.todo).toBe('派外交官守自己的船，猜海盜（部署費 25 G）。');
    expect(diplomat.coach[2]?.lines[1]).toMatch(/^猜中，那個角色作廢，被作廢的對手每人付你 \d+ G。猜錯，退你(一半|\d+%)部署費。$/);
  });
});
