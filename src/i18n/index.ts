import { catalogs } from './catalogs';
import { createI18n, type MessageParams } from './core';
import type { MessageKey } from './zh-Hant';

// The one shared instance. It starts in Chinese, so nothing changes for a page that never picks a language; the UI
// sets the remembered or browser language at start-up (src/ui-v07/i18n).
export const i18n = createI18n<MessageKey>({ catalogs });

/** The text for `key` in the current language. */
export const t = (key: MessageKey, params?: MessageParams): string => i18n.t(key, params);

/**
 * A record of `${prefix}.${id}` messages that reads like the constants it replaces (`GOOD_LABELS[good]`): each value is
 * looked up when it is read, not when the module loads, so it is right whichever language is current by then.
 * `suffix` picks the longer line under the same id (`.text`).
 */
export function labels<I extends string>(prefix: string, ids: readonly I[], suffix = ''): Readonly<Record<I, string>> {
  const record = {} as Record<I, string>;
  for (const id of ids) {
    Object.defineProperty(record, id, { enumerable: true, get: () => t(`${prefix}.${id}${suffix}` as MessageKey) });
  }
  return record;
}

/** The words a message starts with, up to its first {placeholder}: for telling a family of messages apart by prefix in any language. */
export const prefixOf = (key: MessageKey): string => t(key).split('{')[0] ?? '';

/** Joins items with the language's list separator (、 or ", "). */
export const joinList = (items: readonly string[]): string => items.join(t('list.separator'));

/** Joins clauses with the language's clause separator (； or "; "). */
export const joinClauses = (items: readonly string[]): string => items.join(t('list.clauses'));

export { DEFAULT_LOCALE, LOCALES, LOCALE_NAMES, pickLocale, placeholdersOf, createI18n } from './core';
export type { Locale, MessageParams } from './core';
export type { MessageKey } from './zh-Hant';
