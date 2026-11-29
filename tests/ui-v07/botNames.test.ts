import { afterEach, describe, expect, it } from 'vitest';
import { i18n } from '../../src/i18n';
import { localizeBotName } from '../../src/ui-v07/online/botNames';

// The server fills empty seats with bots named in Chinese (src/v07/online/room.ts); the page shows them by the
// language it is in.

afterEach(() => i18n.setLocale('zh-Hant'));

describe('localizeBotName', () => {
  it('leaves the Chinese names as they are in Chinese', () => {
    for (const name of ['黑潮會', '金錨公會', '霧港商團', '凡德商行']) expect(localizeBotName(name)).toBe(name);
  });

  it('shows the same four guilds in English', () => {
    i18n.setLocale('en');
    expect(localizeBotName('黑潮會')).toBe('Black Tide Guild');
    expect(localizeBotName('金錨公會')).toBe('Golden Anchor Guild');
    expect(localizeBotName('霧港商團')).toBe('Mistport Traders');
    expect(localizeBotName('凡德商行')).toBe('Vander & Co.');
  });

  it('never touches a name it does not know', () => {
    i18n.setLocale('en');
    expect(localizeBotName('小明')).toBe('小明');
    expect(localizeBotName('Ana')).toBe('Ana');
  });
});
