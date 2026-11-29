import { catalogs } from './catalogs';
import { createI18n } from './core';
import type { MessageKey } from './zh-Hant';

// The one shared instance. It starts in Chinese, so nothing changes for a page that never picks a language; the UI
// sets the remembered or browser language at start-up (src/ui-v07/i18n).
export const i18n = createI18n<MessageKey>({ catalogs });

/** The text for `key` in the current language. */
export const t = i18n.t;

export { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, pickLocale, placeholdersOf, createI18n } from './core';
export type { Locale, MessageParams } from './core';
export type { MessageKey } from './zh-Hant';
