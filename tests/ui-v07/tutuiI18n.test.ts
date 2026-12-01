import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../src/i18n';
import { CoachCard } from '../../src/ui-v07/tutorial/CoachCard';
import { DieDiagram } from '../../src/ui-v07/tutorial/DieDiagram';
import { TutorialMenu } from '../../src/ui-v07/tutorial/TutorialMenu';

// The tutorial screens in each language: English has no Chinese and no raw key; Chinese keeps its words.

const noop = () => undefined;
const CJK = /[　-〿一-鿿＀-￯]/;
const KEY = /\btutui\.[a-zA-Z.]+\b/;

const view = (number: number, total: number) =>
  ({ step: { title: 'step', lines: ['line'] }, todo: null, ready: false, number, total }) as never;
const card = (number: number, total: number) =>
  renderToStaticMarkup(h(CoachCard, { view: view(number, total), onRead: noop, onSkip: noop, endActions: [{ label: 'x', onClick: noop }] }));

const screens: readonly (readonly [string, () => string])[] = [
  ['CoachCard step', () => card(1, 3)],
  ['DieDiagram', () => renderToStaticMarkup(h(DieDiagram, { successMin: 4, dieMax: 6 }))],
];

beforeAll(() => vi.stubGlobal('localStorage', { getItem: () => null, setItem: noop }));
afterAll(() => vi.unstubAllGlobals());
afterEach(() => i18n.setLocale('zh-Hant'));

describe('tutorial screens in English', () => {
  for (const [name, render] of screens) {
    it(`${name} has no Chinese and no raw key`, () => {
      i18n.setLocale('en');
      const html = render();
      expect(html).not.toMatch(CJK);
      expect(html).not.toMatch(KEY);
    });
  }

  it('TutorialMenu lists the lessons in English', async () => {
    // The lesson names come from the scripts, which read their text when the module loads: load everything again with
    // English chosen first (React too, so the menu and the renderer share one copy).
    vi.resetModules();
    const fresh = await import('../../src/i18n');
    fresh.i18n.setLocale('en');
    const { createElement } = await import('react');
    const { renderToStaticMarkup: render } = await import('react-dom/server');
    const { TutorialMenu } = await import('../../src/ui-v07/tutorial/TutorialMenu');
    const html = render(createElement(TutorialMenu, { onStart: noop, onBack: noop }));
    expect(html).not.toMatch(CJK);
    expect(html).not.toMatch(KEY);
    expect(html).toContain('Tutorial');
  });

  it('has an English name and blurb for every lesson', async () => {
    // The scripts read their text when the module loads, so load them again with English already chosen.
    vi.resetModules();
    const fresh = await import('../../src/i18n');
    fresh.i18n.setLocale('en');
    const { TUTORIALS: english } = await import('../../src/v07/tutorial');
    for (const s of english) {
      for (const text of [s.title, s.summary]) {
        expect(text).not.toMatch(CJK);
        expect(text).not.toMatch(KEY);
      }
    }
  });

  it('says the card buttons in English', () => {
    i18n.setLocale('en');
    const html = screens[0]![1]();
    for (const word of ['Leave', 'Next', '1/3']) expect(html).toContain(word);
  });
});

describe('tutorial screens in Chinese', () => {
  it('still say the words they always had', () => {
    const menu = renderToStaticMarkup(h(TutorialMenu, { onStart: noop, onBack: noop }));
    for (const word of ['新手教學', '基礎', '成長與暗潮', '開局', '返回', '1 / 2', '基礎：出航、買賣與選船', '未完成']) expect(menu).toContain(word);
    for (const word of ['離開教學', '下一步', '1／3', '教學說明']) expect(screens[0]![1]()).toContain(word);
    const die = screens[1]![1]();
    for (const word of ['最終值 4 到 6 抵達（可能掉貨），1 到 3 沉沒', '起始骰', '沉沒', '抵達']) expect(die).toContain(word);
  });
});
