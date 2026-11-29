import { t, type MessageKey } from '../../i18n';

// The server names the bots it seats in empty places in Chinese (FILL_BOTS in src/v07/online/room.ts) and sends those
// names in the room state, so the wire stays as it is; this page shows them in its own language. The four names match
// the bots of a single-player match (menu.setup.bot1..4).

const SERVER_BOTS: Readonly<Record<string, MessageKey>> = {
  凡德商行: 'menu.setup.bot1',
  黑潮會: 'menu.setup.bot2',
  金錨公會: 'menu.setup.bot3',
  霧港商團: 'menu.setup.bot4',
};

/** `name` as shown on this page: a server filler bot's name in the current language, any other name unchanged. */
export function localizeBotName(name: string): string {
  const key = SERVER_BOTS[name];
  return key === undefined ? name : t(key);
}
