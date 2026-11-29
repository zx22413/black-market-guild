import { describe, expect, it } from 'vitest';
import { LOCALE_KEY, chooseLocale, localeUrlWithoutParam, otherLocale, readStoredLocale, storeLocale, type LocaleStorage } from '../../src/ui-v07/i18n/locale';

function fakeStorage(initial: Record<string, string> = {}): LocaleStorage & { readonly data: Record<string, string> } {
  const data = { ...initial };
  return {
    data,
    getItem: (key) => data[key] ?? null,
    setItem: (key, value) => {
      data[key] = value;
    },
  };
}

describe('readStoredLocale / storeLocale', () => {
  it('remembers the chosen language', () => {
    const storage = fakeStorage();
    expect(readStoredLocale(storage)).toBeNull();
    storeLocale('en', storage);
    expect(storage.data[LOCALE_KEY]).toBe('en');
    expect(readStoredLocale(storage)).toBe('en');
  });

  it('ignores a stored value that is not a supported language', () => {
    expect(readStoredLocale(fakeStorage({ [LOCALE_KEY]: 'fr' }))).toBeNull();
  });

  it('survives storage that is missing or throws', () => {
    expect(readStoredLocale(undefined)).toBeNull();
    const broken: LocaleStorage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readStoredLocale(broken)).toBeNull();
    expect(() => storeLocale('en', broken)).not.toThrow();
  });
});

describe('chooseLocale', () => {
  it('lets ?lang= win, so a shared link can open in English', () => {
    expect(chooseLocale({ query: 'en', stored: 'zh-Hant', languages: ['zh-TW'] })).toBe('en');
    expect(chooseLocale({ query: 'zh-Hant', stored: 'en', languages: ['en-US'] })).toBe('zh-Hant');
  });

  it('accepts the short Chinese spellings in ?lang=', () => {
    expect(chooseLocale({ query: 'zh', stored: null, languages: ['en'] })).toBe('zh-Hant');
    expect(chooseLocale({ query: 'zh-TW', stored: null, languages: ['en'] })).toBe('zh-Hant');
  });

  it('then uses what the player chose before', () => {
    expect(chooseLocale({ query: null, stored: 'zh-Hant', languages: ['en-US'] })).toBe('zh-Hant');
    expect(chooseLocale({ query: null, stored: 'en', languages: ['zh-TW'] })).toBe('en');
  });

  it('then the browser language, and Chinese when nothing matches', () => {
    expect(chooseLocale({ query: null, stored: null, languages: ['en-GB'] })).toBe('en');
    expect(chooseLocale({ query: null, stored: null, languages: ['zh-TW', 'en'] })).toBe('zh-Hant');
    expect(chooseLocale({ query: null, stored: null, languages: ['fr'] })).toBe('zh-Hant');
  });

  it('ignores an unknown ?lang= value', () => {
    expect(chooseLocale({ query: 'xx', stored: 'en', languages: ['zh-TW'] })).toBe('en');
  });
});

describe('otherLocale', () => {
  it('flips between the two languages', () => {
    expect(otherLocale('en')).toBe('zh-Hant');
    expect(otherLocale('zh-Hant')).toBe('en');
  });
});

describe('localeUrlWithoutParam', () => {
  it('drops ?lang= and keeps the rest of the address', () => {
    expect(localeUrlWithoutParam('https://contrabay.lbdog.uk/?lang=en&src=reddit#x')).toBe('/?src=reddit#x');
    expect(localeUrlWithoutParam('https://contrabay.lbdog.uk/?lang=en')).toBe('/');
    expect(localeUrlWithoutParam('https://contrabay.lbdog.uk/v07.html?dev=skin-lab')).toBe('/v07.html?dev=skin-lab');
  });
});
