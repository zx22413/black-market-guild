import { describe, expect, it, vi } from 'vitest';
import { createI18n, pickLocale, placeholdersOf, type Catalogs } from '../../src/i18n/core';
import { catalogs } from '../../src/i18n/catalogs';

const sample: Catalogs<'hello' | 'crates' | 'only-zh'> = {
  'zh-Hant': { hello: '你好，{name}', crates: '{count} 箱', 'only-zh': '只有中文' },
  en: { hello: 'Hello, {name}', crates_one: '{count} crate', crates_other: '{count} crates' },
};

describe('pickLocale', () => {
  it('maps browser language tags to a supported locale', () => {
    expect(pickLocale(['en-US', 'en'])).toBe('en');
    expect(pickLocale(['zh-TW'])).toBe('zh-Hant');
    expect(pickLocale(['zh-Hant-HK'])).toBe('zh-Hant');
  });

  it('takes the first tag it recognises and falls back to the default', () => {
    expect(pickLocale(['fr-FR', 'en-GB'])).toBe('en');
    expect(pickLocale(['fr-FR', 'de'])).toBe('zh-Hant');
    expect(pickLocale([])).toBe('zh-Hant');
  });

  it('treats simplified Chinese as the Chinese default, not English', () => {
    expect(pickLocale(['zh-CN'])).toBe('zh-Hant');
  });
});

describe('createI18n', () => {
  it('starts in the given locale and translates with parameters', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'en' });
    expect(i18n.t('hello', { name: 'Ana' })).toBe('Hello, Ana');
    i18n.setLocale('zh-Hant');
    expect(i18n.t('hello', { name: 'Ana' })).toBe('你好，Ana');
  });

  it('picks the plural form by count in English', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'en' });
    expect(i18n.t('crates', { count: 1 })).toBe('1 crate');
    expect(i18n.t('crates', { count: 0 })).toBe('0 crates');
    expect(i18n.t('crates', { count: 2 })).toBe('2 crates');
  });

  it('uses the plain key where the language has no plural forms', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'zh-Hant' });
    expect(i18n.t('crates', { count: 3 })).toBe('3 箱');
  });

  it('falls back to the Chinese text, then to the key, when a key is missing', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'en' });
    expect(i18n.t('only-zh')).toBe('只有中文');
    expect(i18n.t('nope' as 'hello')).toBe('nope');
  });

  it('leaves an unknown placeholder visible instead of throwing', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'en' });
    expect(i18n.t('hello')).toBe('Hello, {name}');
  });

  it('tells subscribers when the locale changes, and only then', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'en' });
    const listener = vi.fn();
    const unsubscribe = i18n.subscribe(listener);
    i18n.setLocale('en');
    expect(listener).not.toHaveBeenCalled();
    i18n.setLocale('zh-Hant');
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    i18n.setLocale('en');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('reports the current locale', () => {
    const i18n = createI18n({ catalogs: sample, locale: 'en' });
    expect(i18n.locale()).toBe('en');
    i18n.setLocale('zh-Hant');
    expect(i18n.locale()).toBe('zh-Hant');
  });
});

describe('placeholdersOf', () => {
  it('lists the placeholder names of a message once each, sorted', () => {
    expect(placeholdersOf('{b} and {a} then {b}')).toEqual(['a', 'b']);
    expect(placeholdersOf('no placeholders')).toEqual([]);
  });
});

describe('the shipped catalogs', () => {
  const zh = catalogs['zh-Hant'] as Readonly<Record<string, string>>;
  const en = catalogs.en as Readonly<Record<string, string>>;
  const enBase = (key: string): string | undefined => en[key] ?? en[`${key}_other`];

  it('has an English entry for every Chinese key', () => {
    const missing = Object.keys(zh).filter((key) => enBase(key) === undefined);
    expect(missing).toEqual([]);
  });

  it('has no English key without a Chinese source', () => {
    const base = (key: string): string => key.replace(/_(zero|one|two|few|many|other)$/, '');
    const extra = Object.keys(en).filter((key) => zh[base(key)] === undefined);
    expect(extra).toEqual([]);
  });

  it('uses the same placeholders in both languages', () => {
    const mismatched = Object.keys(zh).filter((key) => {
      const english = enBase(key);
      return english !== undefined && placeholdersOf(english).join() !== placeholdersOf(zh[key] ?? '').join();
    });
    expect(mismatched).toEqual([]);
  });

  it('gives every plural English message both a one and an other form', () => {
    const ones = Object.keys(en).filter((key) => key.endsWith('_one'));
    for (const key of ones) expect(en[key.replace(/_one$/, '_other')]).toBeDefined();
  });
});

describe('the area files', () => {
  const areas = import.meta.glob('../../src/i18n/zh/*.ts', { eager: true }) as Record<string, Record<string, Record<string, string>>>;

  it('keep every key under their own area prefix, so two areas cannot collide', () => {
    const wrong: string[] = [];
    for (const [path, mod] of Object.entries(areas)) {
      const area = /\/([^/]+)\.ts$/.exec(path)?.[1] ?? '';
      if (area === 'labels') continue;
      for (const key of Object.keys(Object.values(mod)[0] ?? {})) if (!key.startsWith(`${area}.`)) wrong.push(`${area}: ${key}`);
    }
    expect(wrong).toEqual([]);
  });

  it('never define the same key twice across areas', () => {
    const seen = new Map<string, string>();
    const duplicates: string[] = [];
    for (const [path, mod] of Object.entries(areas)) {
      for (const key of Object.keys(Object.values(mod)[0] ?? {})) {
        if (seen.has(key)) duplicates.push(`${key} in ${seen.get(key)} and ${path}`);
        seen.set(key, path);
      }
    }
    expect(duplicates).toEqual([]);
  });
});
