import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { RULES_CURRENT, TIDE_KINDS, type MatchEvent, type VoyageEventId } from '../../src/v07/game';
import { gambleText } from '../../src/ui-v07/beats/gambleShow';
import { RULES_TABS } from '../../src/ui-v07/table3d/RulesPanel';
import { inspectionLabel } from '../../src/ui-v07/table3d/inspectionShow';
import { bossText, bossTitle, roundCards } from '../../src/ui-v07/table3d/roundCard';
import { TIDE_LABELS, advanceCards, roundLabel, tideShield, tideStatus, tideText } from '../../src/ui-v07/table3d/tideModel';

// The resolution texts read the current language when they are called, so the same functions give Chinese in zh-Hant
// and English in en, with no Chinese left over, no message key showing through and no {placeholder} left unfilled.

const CJK = /[　-〿一-鿿＀-￯]/;
const KEYLIKE = /\bresolve\.[A-Za-z0-9.-]+/;
const R = RULES_CURRENT;
const EVENTS: readonly VoyageEventId[] = ['tailwind', 'storm', 'sea-fog', 'moonless-night', 'black-market-rush', 'calm-seas'];

afterEach(() => i18n.setLocale('zh-Hant'));

const asEvents = (events: readonly object[]): MatchEvent[] => events as unknown as MatchEvent[];

function allTexts(): readonly string[] {
  const status = tideStatus(asEvents([{ type: 'tide-candidates', candidates: ['storm', 'crash'] }, { type: 'dark-tide-rising', round: 4 }, { type: 'tide-revealed', round: 4, tide: 'storm' }]));
  const cards = [
    ...roundCards(
      asEvents([
        { type: 'tide-candidates', candidates: ['storm', 'pirate'] },
        { type: 'voyage-event-revealed', round: 2, event: 'storm' },
        { type: 'boss-event', round: 2 },
        { type: 'dark-tide-rising', round: 4 },
        { type: 'tide-revealed', round: 4, tide: 'storm' },
      ]),
      2,
      R,
    ),
    ...roundCards(asEvents([{ type: 'dark-tide-rising', round: 4 }, { type: 'tide-revealed', round: 4, tide: 'pirate' }]), 4, R),
    ...(['final-market', 'open-market', 'last-gamble', null] as const).flatMap((effect) => roundCards(asEvents([{ type: 'final-round', round: 7, effect }]), 7, R)),
  ];
  return [
    ...TIDE_KINDS.flatMap((tide) => [TIDE_LABELS[tide], tideShield(R, tide), tideText(R, tide)]),
    ...EVENTS.flatMap((event) => [bossTitle(event), bossText(R, event)]),
    ...cards.flatMap((card) => [card.title, ...card.lines]),
    ...advanceCards(R, status).flatMap((c) => [c.title, c.line]),
    ...advanceCards(R, tideStatus([])).flatMap((c) => [c.title, c.line]),
    roundLabel(0, 6, status, true),
    roundLabel(3, 6, status, false),
    roundLabel(3, 6, status, true),
    roundLabel(5, 6, { ...status, finalRound: 5 }, true),
    inspectionLabel({ crates: 2, value: 40 }),
    inspectionLabel({ crates: 1, value: 20, covered: true }),
    ...[true, false].flatMap((picked) => [gambleText({ dice: [4, 4], kept: 0, value: 4, tie: true }, picked), gambleText({ dice: [2, 5], kept: 1, value: 5, tie: false }, picked), gambleText({ dice: [3, 3, 3], kept: 0, value: 3, tie: true }, picked)].flatMap((g) => [g.title, g.note])),
    ...RULES_TABS.map((tab) => tab.label),
  ];
}

describe('resolution texts in English', () => {
  it('leaves no Chinese, no raw key and no placeholder in any text', () => {
    i18n.setLocale('en');
    const texts = allTexts();
    expect(texts.length).toBeGreaterThan(50);
    expect(texts.filter((text) => CJK.test(text) || KEYLIKE.test(text) || /\{\w+\}/.test(text))).toEqual([]);
  });

  it('uses the glossary words', () => {
    i18n.setLocale('en');
    expect(TIDE_LABELS.storm).toBe('Storm Tide');
    expect(TIDE_LABELS.crash).toBe('Crash Tide');
    expect(bossTitle('sea-fog')).toBe('Pirate Ambush');
    expect(bossTitle('black-market-rush')).toBe('Crackdown');
    expect(bossTitle('calm-seas')).toBe('Glut');
    expect(advanceCards(R, tideStatus([])).map((c) => c.title)).toEqual(['Undertow Rising', 'Grand Bazaar']);
  });

  it('writes crate counts in the singular and the plural', () => {
    i18n.setLocale('en');
    expect(inspectionLabel({ crates: 1, value: 20, covered: true })).toContain('1 crate of');
    expect(inspectionLabel({ crates: 3, value: 20, covered: true })).toContain('3 crates of');
  });
});

describe('resolution texts in Chinese', () => {
  it('keeps the wording the table always had', () => {
    expect(TIDE_LABELS.pirate).toBe('海盜潮');
    expect(bossTitle('calm-seas')).toBe('貨滿為患');
    expect(bossTitle('tailwind')).toBe('順風');
    expect(roundLabel(3, 6, tideStatus([]), false)).toBe('第 3／6 回合');
    expect(roundLabel(0, 6, tideStatus([]), true)).toBe('選島');
    expect(inspectionLabel({ crates: 2, value: 40 })).toBe('查扣軍火 2 箱，少賺 40 G');
    expect(gambleText({ dice: [4, 4], kept: 0, value: 4, tie: true }, true)).toEqual({ title: '取高的 4', note: '兩顆都是 4' });
    expect(gambleText({ dice: [2, 5], kept: 1, value: 5, tie: false }, true).note).toBe('擲出 2 與 5');
    expect(RULES_TABS.map((tab) => tab.label).join('')).toBe('玩法角色島嶼船建築貨品事件計分連線');
  });
});
