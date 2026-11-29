// A small message lookup for the player-facing text (no dependency). Pure: no DOM, no storage, so the tutorial
// scripts under src/v07 and the UI can both use it; where the chosen language is remembered is the UI's job.
//
// - Chinese (zh-Hant) is the source language and the fallback: a key missing in another language shows the
//   Chinese text, and a key missing everywhere shows the key itself, so a gap is visible but never a crash.
// - `{name}` is replaced by params.name; a placeholder with no param stays as written.
// - Plurals: pass `count` and give the message as `key_one` / `key_other` (the forms Intl.PluralRules names);
//   a language without those forms (Chinese) just uses the plain `key`.

export type Locale = 'zh-Hant' | 'en';

export const LOCALES: readonly Locale[] = ['zh-Hant', 'en'];
export const DEFAULT_LOCALE: Locale = 'zh-Hant';

/** The name a language is listed under in its own words, for the language switch. */
export const LOCALE_NAMES: Readonly<Record<Locale, string>> = { 'zh-Hant': '繁體中文', en: 'English' };

export type MessageParams = Readonly<Record<string, string | number>>;

type PluralSuffix = 'zero' | 'one' | 'two' | 'few' | 'many' | 'other';

/** One language's messages. The Chinese catalog is the source of truth for which keys exist. */
export type Catalog<K extends string = string> = Readonly<Partial<Record<K | `${K}_${PluralSuffix}`, string>>>;

export interface Catalogs<K extends string = string> {
  readonly 'zh-Hant': Readonly<Record<K, string>>;
  readonly en: Catalog<K>;
}

/** Which supported locale a list of browser language tags (navigator.languages) points at; Chinese when none does. */
export function pickLocale(languages: readonly string[]): Locale {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split('-')[0];
    if (primary === 'en') return 'en';
    if (primary === 'zh') return 'zh-Hant';
  }
  return DEFAULT_LOCALE;
}

/** The placeholder names in a message, each once, sorted: what two translations of one message must agree on. */
export function placeholdersOf(message: string): string[] {
  const names = new Set<string>();
  for (const match of message.matchAll(/\{(\w+)\}/g)) names.add(match[1] ?? '');
  return [...names].sort();
}

function fill(message: string, params: MessageParams | undefined): string {
  if (params === undefined) return message;
  return message.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = params[name];
    return value === undefined ? whole : String(value);
  });
}

export interface I18n<K extends string> {
  /** The text for `key` in the current language, with params filled in. */
  t(key: K, params?: MessageParams): string;
  locale(): Locale;
  setLocale(locale: Locale): void;
  /** Called after the locale changes; returns the function that stops listening. */
  subscribe(listener: () => void): () => void;
}

export function createI18n<K extends string>(options: { readonly catalogs: Catalogs<K>; readonly locale?: Locale }): I18n<K> {
  const { catalogs } = options;
  let current: Locale = options.locale ?? DEFAULT_LOCALE;
  const listeners = new Set<() => void>();
  const rules = new Map<Locale, Intl.PluralRules>();

  const lookup = (locale: Locale, key: string, count: number | undefined): string | undefined => {
    const catalog = catalogs[locale] as Readonly<Record<string, string | undefined>>;
    if (count !== undefined) {
      let pluralRules = rules.get(locale);
      if (pluralRules === undefined) {
        pluralRules = new Intl.PluralRules(locale);
        rules.set(locale, pluralRules);
      }
      const form = catalog[`${key}_${pluralRules.select(count)}`];
      if (form !== undefined) return form;
    }
    return catalog[key];
  };

  return {
    t(key, params) {
      const count = typeof params?.count === 'number' ? params.count : undefined;
      const message = lookup(current, key, count) ?? lookup(DEFAULT_LOCALE, key, count) ?? key;
      return fill(message, params);
    },
    locale: () => current,
    setLocale(locale) {
      if (locale === current) return;
      current = locale;
      for (const listener of [...listeners]) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
