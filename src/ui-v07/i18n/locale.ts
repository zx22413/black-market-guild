import { DEFAULT_LOCALE, LOCALES, i18n, pickLocale, t, type Locale } from '../../i18n';

// Which language the page shows. Order of precedence: `?lang=` in the address (so a link shared on Reddit or itch can
// open in English), then what this browser chose before, then the browser's own language, then Chinese. The choice is
// a per-viewer convenience like tutorial/welcome.ts: with storage blocked it simply falls back to the browser language.
// Switching saves the choice and reloads the page, so nothing keeps text of the old language (the 3D table, cached
// strings, old components).

export const LOCALE_KEY = 'bmg.v07.locale';
const QUERY = 'lang';

export interface LocaleStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const isLocale = (value: string | null | undefined): value is Locale => LOCALES.includes(value as Locale);

/** The language a `?lang=` value names: the supported tags themselves, and `zh` / `zh-TW` for Chinese. */
function fromQuery(value: string | null): Locale | null {
  if (value === null) return null;
  if (isLocale(value)) return value;
  const lower = value.toLowerCase();
  if (lower === 'en') return 'en';
  if (lower === 'zh' || lower === 'zh-tw' || lower === 'zh-hant') return 'zh-Hant';
  return null;
}

export function readStoredLocale(storage: LocaleStorage | undefined): Locale | null {
  try {
    const value = storage?.getItem(LOCALE_KEY) ?? null;
    return isLocale(value) ? value : null;
  } catch {
    return null;
  }
}

export function storeLocale(locale: Locale, storage: LocaleStorage | undefined): void {
  try {
    storage?.setItem(LOCALE_KEY, locale);
  } catch {
    // Storage unavailable: the language falls back to the browser's next time.
  }
}

export function chooseLocale(input: { readonly query: string | null; readonly stored: Locale | null; readonly languages: readonly string[] }): Locale {
  return fromQuery(input.query) ?? input.stored ?? pickLocale(input.languages) ?? DEFAULT_LOCALE;
}

export const otherLocale = (locale: Locale): Locale => (locale === 'en' ? 'zh-Hant' : 'en');

/** The page's own address without `?lang=` (path, other parameters and hash kept), for the reload after a switch. */
export function localeUrlWithoutParam(href: string): string {
  const url = new URL(href);
  url.searchParams.delete(QUERY);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Start-up: pick the language, make it the current one, and set the page's `lang` and title to match. Run before the
 * first render. A `?lang=` choice is remembered too, so the next visit without it keeps the language.
 */
export function initLocale(): Locale {
  const storage = globalThis.localStorage as LocaleStorage | undefined;
  const query = new URLSearchParams(globalThis.location?.search ?? '').get(QUERY);
  const locale = chooseLocale({ query, stored: readStoredLocale(storage), languages: globalThis.navigator?.languages ?? [] });
  if (fromQuery(query) !== null) storeLocale(locale, storage);
  i18n.setLocale(locale);
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale === 'en' ? 'en' : 'zh-Hant-TW';
    document.title = t('app.title');
  }
  return locale;
}

/** Remember `locale` and reload (without `?lang=`, which would override it). */
export function switchLocale(locale: Locale): void {
  storeLocale(locale, globalThis.localStorage as LocaleStorage | undefined);
  globalThis.location.assign(localeUrlWithoutParam(globalThis.location.href));
}
