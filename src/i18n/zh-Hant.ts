// The Chinese messages: the source language, and the list of message keys (`MessageKey`). Each area has its own file
// under ./zh (keys start with the area name); names and wording restate docs/game-design.md, and the English terms are
// fixed in docs/i18n/en-glossary.md.

import { devlogZh } from './zh/devlog';
import { labelsZh } from './zh/labels';
import { lessonsZh } from './zh/lessons';
import { scenariosZh } from './zh/scenarios';
import { tutuiZh } from './zh/tutui';
import { miscZh } from './zh/misc';
import { menuZh } from './zh/menu';
import { investZh } from './zh/invest';
import { resolveZh } from './zh/resolve';
import { sharedZh } from './zh/shared';
import { onlineZh } from './zh/online';

export const zhHant = {
  ...labelsZh,
  ...devlogZh,
  ...lessonsZh,
  ...scenariosZh,
  ...tutuiZh,
  ...miscZh,
  ...menuZh,
  ...investZh,
  ...resolveZh,
  ...sharedZh,
  ...onlineZh,
} as const;

export type MessageKey = keyof typeof zhHant;
