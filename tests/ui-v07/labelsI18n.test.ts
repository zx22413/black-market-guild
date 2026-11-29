import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { GOODS, ISLAND_IDS, ROLE_IDS, RULES_BUILDINGS, RULES_CURRENT, SHIP_TYPE_IDS, V08_BUILDING_IDS } from '../../src/v07/game';
import {
  BUILDING_LABELS,
  BUILDING_TEXT,
  CASH_REASON_LABELS,
  GOOD_LABELS,
  ISLAND_LABELS,
  ISLAND_TEXT,
  ROLE_LABELS,
  ROLE_TEXT,
  SHIP_TYPE_LABELS,
  SHIP_TYPE_TEXT,
  VOYAGE_EVENT_LABELS,
  VOYAGE_EVENT_TEXT,
  islandText,
  marketIslandLabel,
  marketIslandText,
  wantedText,
  wealthRuleText,
} from '../../src/ui-v07/labels';
import { FACILITY_LABELS, SKILL_LABELS, facilityShield, facilityText, skillText } from '../../src/ui-v07/table/v08Text';

// The labels read the current language each time they are read (src/i18n labels()), so the same constants must come
// out Chinese in zh-Hant and English in en, with no Chinese left over and no message key showing through.

const CJK = /[　-〿一-鿿＀-￯]/;
const KEYLIKE = /^[a-z0-9-]+(\.[a-zA-Z0-9-]+)+$/;

afterEach(() => i18n.setLocale('zh-Hant'));

/** Every player-facing text these modules can produce under the live rules and the old building rules. */
function allTexts(): readonly (readonly [string, string | null])[] {
  const R = RULES_CURRENT;
  return [
    ...Object.entries(GOOD_LABELS),
    ...Object.entries(ROLE_LABELS),
    ...Object.entries(ROLE_TEXT),
    ...Object.entries(BUILDING_LABELS),
    ...Object.entries(BUILDING_TEXT),
    ...Object.entries(ISLAND_LABELS),
    ...Object.entries(VOYAGE_EVENT_LABELS),
    ...Object.entries(VOYAGE_EVENT_TEXT),
    ...Object.entries(SHIP_TYPE_LABELS),
    ...Object.entries(SHIP_TYPE_TEXT),
    ...Object.entries(CASH_REASON_LABELS),
    ...Object.entries(FACILITY_LABELS),
    ...Object.entries(SKILL_LABELS),
    ...ISLAND_IDS.flatMap((i) => [[`ISLAND_TEXT.${i}.pro`, ISLAND_TEXT[i].pro] as const, [`ISLAND_TEXT.${i}.con`, ISLAND_TEXT[i].con] as const]),
    ...ISLAND_IDS.flatMap((i) => [[`islandText(${i}).pro`, islandText(R, i).pro] as const, [`islandText(${i}).con`, islandText(R, i).con] as const]),
    ...ISLAND_IDS.flatMap((i) => [[`islandText(old ${i}).pro`, islandText(RULES_BUILDINGS, i).pro] as const, [`islandText(old ${i}).con`, islandText(RULES_BUILDINGS, i).con] as const]),
    ...V08_BUILDING_IDS.flatMap((b) => [[`facilityText(${b})`, facilityText(R, b)] as const, [`facilityShield(${b})`, facilityShield(R, b)] as const]),
    ...SHIP_TYPE_IDS.map((s) => [`skillText(${s})`, skillText(R, s)] as const),
    ['marketIslandLabel', marketIslandLabel()],
    ['marketIslandText', marketIslandText()],
    ['wantedText', wantedText(R.wanted.lootBonus)],
    ['wealthRuleText', wealthRuleText()],
  ];
}

describe('labels in English', () => {
  it('leaves no Chinese and no raw message key in any text', () => {
    i18n.setLocale('en');
    expect(allTexts().length).toBeGreaterThan(100);
    const bad = allTexts().filter(([, text]) => text !== null && (CJK.test(text) || KEYLIKE.test(text) || /\{\w+\}/.test(text)));
    expect(bad).toEqual([]);
  });

  it('names the pieces with the glossary words', () => {
    i18n.setLocale('en');
    expect(GOOD_LABELS.arms).toBe('Arms');
    expect(ROLE_LABELS.customs).toBe('Customs');
    expect(SHIP_TYPE_LABELS.freighter).toBe('Leviathan');
    expect(FACILITY_LABELS.repairyard).toBe('Dock Works');
    expect(ISLAND_LABELS.lumber).toBe('Shipyard Isle');
    expect(VOYAGE_EVENT_LABELS['moonless-night']).toBe('Moonless Night');
    expect(marketIslandLabel()).toBe('Bazaar Port');
  });

  it('says crate or crates by the number', () => {
    i18n.setLocale('en');
    const one = { ...RULES_CURRENT, v08: { ...RULES_CURRENT.v08, repairyard: { ...RULES_CURRENT.v08.repairyard, save: 1 } } };
    const two = { ...RULES_CURRENT, v08: { ...RULES_CURRENT.v08, repairyard: { ...RULES_CURRENT.v08.repairyard, save: 2 } } };
    expect(facilityText(one, 'repairyard')).toMatch(/Lose 1 fewer crate on/);
    expect(facilityText(two, 'repairyard')).toMatch(/Lose 2 fewer crates on/);
  });

  it('keeps the numbers of the rules in the sentences', () => {
    i18n.setLocale('en');
    expect(wantedText(100)).toContain('100 G');
    expect(skillText(RULES_CURRENT, 'gambler')).toContain(`×${RULES_CURRENT.v08.raise.multiplier / 100}`);
  });
});

describe('labels after switching back to Chinese', () => {
  it('reads Chinese again without reloading anything', () => {
    i18n.setLocale('en');
    expect(GOOD_LABELS.wood).toBe('Wood');
    i18n.setLocale('zh-Hant');
    expect(GOOD_LABELS.wood).toBe('木材');
    expect(GOODS.map((g) => GOOD_LABELS[g])).toEqual(['木材', '鐵礦', '香料', '軍火']);
    expect(ROLE_IDS.map((r) => ROLE_LABELS[r])).toContain('外交官');
  });
});
