import type { Catalogs } from './core';
import { en } from './en';
import { zhHant, type MessageKey } from './zh-Hant';

export const catalogs: Catalogs<MessageKey> = { 'zh-Hant': zhHant, en };
