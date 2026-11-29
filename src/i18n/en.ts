import type { Catalog } from './core';
import { devlogEn } from './en/devlog';
import { labelsEn } from './en/labels';
import { lessonsEn } from './en/lessons';
import { scenariosEn } from './en/scenarios';
import { tutuiEn } from './en/tutui';
import { miscEn } from './en/misc';
import { menuEn } from './en/menu';
import { investEn } from './en/invest';
import { resolveEn } from './en/resolve';
import { sharedEn } from './en/shared';
import { onlineEn } from './en/online';
import type { MessageKey } from './zh-Hant';

// The English messages, one file per area under ./en. Terms follow docs/i18n/en-glossary.md; keep labels short.

export const en: Catalog<MessageKey> = {
  ...labelsEn,
  ...devlogEn,
  ...lessonsEn,
  ...scenariosEn,
  ...tutuiEn,
  ...miscEn,
  ...menuEn,
  ...investEn,
  ...resolveEn,
  ...sharedEn,
  ...onlineEn,
};
