import { t, type MessageKey } from '../../i18n';
import { onlineZh } from '../../i18n/zh/online';

// The server (server/rooms.ts, src/v07/online/room.ts) refuses in Chinese and the wire stays as it is. The client
// matches the text it got against the Chinese `online.server.*` messages and shows that message in the current
// language; a text it does not know (a newer server) is shown as received.

interface Known {
  readonly key: MessageKey;
  readonly pattern: RegExp;
  readonly names: readonly string[];
}

const escape = (text: string): string => text.replace(/[.*+?^$()|[\]\\]/g, '\\$&');

function compile(key: MessageKey, template: string): Known {
  const names: string[] = [];
  const source = template
    .split(/\{(\w+)\}/)
    .map((part, i) => {
      if (i % 2 === 0) return escape(part);
      names.push(part);
      return '(.+)';
    })
    .join('');
  return { key, pattern: new RegExp(`^${source}$`), names };
}

const KNOWN: readonly Known[] = (Object.entries(onlineZh) as [MessageKey, string][])
  .filter(([key]) => key.startsWith('online.server.'))
  .map(([key, template]) => compile(key, template));

/** The server's refusal `message` in the current language (the text itself when it is not one we know). */
export function serverNotice(message: string): string {
  for (const known of KNOWN) {
    const match = known.pattern.exec(message);
    if (!match) continue;
    // A list the server joined with the Chinese separator becomes the current language's.
    const params = Object.fromEntries(known.names.map((name, i) => [name, (match[i + 1] ?? '').split('、').join(t('list.separator'))]));
    return t(known.key, params);
  }
  return message;
}
