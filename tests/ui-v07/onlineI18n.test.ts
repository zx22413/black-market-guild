import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { TIMEOUT_DEFAULT, limitLabel, onlineRules } from '../../src/ui-v07/online/clockText';
import { serverNotice } from '../../src/ui-v07/online/serverNotice';

// The online texts read the current language when they are used; English must be all English, with no message
// key and no {placeholder} showing through.

const CJK = /[　-〿一-鿿＀-￯]/;
const KEYLIKE = /\bonline\.[a-zA-Z.-]+/;
const PLACEHOLDER = /\{\w+\}/;

const clean = (text: string): void => {
  expect(text).not.toMatch(CJK);
  expect(text).not.toMatch(KEYLIKE);
  expect(text).not.toMatch(PLACEHOLDER);
  expect(text.trim()).not.toBe('');
};

describe('online texts in English', () => {
  afterEach(() => i18n.setLocale('zh-Hant'));

  it('has clean timeout defaults, limits and rules', () => {
    i18n.setLocale('en');
    Object.values(TIMEOUT_DEFAULT).forEach(clean);
    [60, 120, 300].map(limitLabel).forEach(clean);
    for (const rule of onlineRules()) {
      clean(rule.title);
      clean(rule.text);
    }
  });

  it('translates the Chinese refusals the server sends and passes unknown ones through', () => {
    const sent = [
      '房主已將你移出這個房間',
      '房間已滿',
      '限時只能選 60、120、300 秒',
      '座位數需介於 2 到 4',
      '建立房間太頻繁，請過幾分鐘再試',
      '對局已經開始，無法加入',
      '對局已經開始',
    ];
    i18n.setLocale('en');
    for (const message of sent) clean(serverNotice(message));
    expect(serverNotice('限時只能選 60、120、300 秒')).toContain('60, 120, 300');
    expect(serverNotice('座位數需介於 2 到 4')).toContain('between 2 and 4');
    expect(serverNotice('some new server text')).toBe('some new server text');
  });

  it('leaves the Chinese refusals as the server wrote them', () => {
    for (const message of ['限時只能選 60、120、300 秒', '座位數需介於 2 到 4', '對局已經開始，座位會保留', '房主已鎖房，無法入座']) {
      expect(serverNotice(message)).toBe(message);
    }
  });
});
