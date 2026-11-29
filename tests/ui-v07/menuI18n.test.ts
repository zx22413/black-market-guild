import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { i18n } from '../../src/i18n';
import { FeedbackBox } from '../../src/ui-v07/analytics/FeedbackBox';
import { PrivacyNote } from '../../src/ui-v07/analytics/PrivacyNote';
import { LocalSetup } from '../../src/ui-v07/menu/LocalSetup';
import { MainMenu } from '../../src/ui-v07/menu/MainMenu';
import { StartGate } from '../../src/ui-v07/menu/StartGate';
import { WelcomePrompt } from '../../src/ui-v07/menu/WelcomePrompt';

// The sound toggle reads an external store the server renderer cannot snapshot; it has no words of its own to check here.
vi.mock('../../src/ui-v07/audio/SoundToggle', () => ({ SoundToggle: () => null }));

// The menu screens, rendered once in each language: English must have no Chinese and no raw message key left; Chinese
// must still carry the words the menu always had.

const noop = () => undefined;
const CJK = /[　-〿一-鿿＀-￯]/;
/**
 * Left out on purpose: the wordmark (artwork, an SVG whose small Chinese name stays in the English logo) and the language
 * switch, which names the other language in its own words.
 */
const withoutArt = (html: string): string => html.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<button[^>]*aria-label="Language"[^>]*>[\s\S]*?<\/button>/g, '');
const KEY = /\bmenu\.[a-zA-Z.]+\b/;

const screens: readonly (readonly [string, () => string])[] = [
  ['StartGate', () => renderToStaticMarkup(h(StartGate, { onStart: noop }))],
  ['MainMenu', () => renderToStaticMarkup(h(MainMenu, { lastRoom: 'ABCD', onRejoin: noop, onLocal: noop, onOnline: noop, onTutorial: noop }))],
  ['WelcomePrompt', () => renderToStaticMarkup(h(WelcomePrompt, { onTutorial: noop, onSkip: noop }))],
  ['PrivacyNote', () => renderToStaticMarkup(h(PrivacyNote))],
  ['LocalSetup', () => renderToStaticMarkup(h(LocalSetup, { onStart: noop, onBack: noop }))],
  ['FeedbackBox', () => renderToStaticMarkup(h(FeedbackBox, { mode: 'local' }))],
];

// The tests run in Node, so give the few browser globals the menu reads a harmless stand-in.
beforeAll(() => vi.stubGlobal('navigator', { languages: ['zh-TW'], doNotTrack: null }));
afterAll(() => vi.unstubAllGlobals());
afterEach(() => i18n.setLocale('zh-Hant'));

describe('menu screens in English', () => {
  for (const [name, render] of screens) {
    it(`${name} has no Chinese and no raw key`, () => {
      i18n.setLocale('en');
      const html = withoutArt(render());
      expect(html).not.toMatch(CJK);
      expect(html).not.toMatch(KEY);
    });
  }

  it('says the menu words in English', () => {
    i18n.setLocale('en');
    const html = screens[1]![1]();
    for (const word of ['Single Player', 'Online Room', 'Tutorial', 'Rules', 'Dev Log', 'Back to Room']) expect(html).toContain(word);
  });
});

describe('menu screens in Chinese', () => {
  it('still say the words the menu always had', () => {
    const html = screens[1]![1]();
    for (const word of ['單機對局', '線上房間', '新手教學', '規則書', '開發日誌', '回到房間']) expect(html).toContain(word);
    expect(screens[0]![1]()).toContain('點擊開始遊戲');
    expect(screens[4]![1]()).toContain('1 對 3');
  });
});
