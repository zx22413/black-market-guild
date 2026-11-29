// The dev log shown from the main menu: one entry per version, newest first. Player-facing words
// only; the rules themselves live in docs/game-design.md and the changelog in docs/changelog.md.
// Add a new version at the top and the 「新」 dot on the menu button comes back by itself.

import { t, type MessageKey } from '../../i18n';

export interface DevLogSection {
  readonly title: string;
  readonly items: readonly string[];
}

export interface DevLogEntry {
  /** Shown as the heading, such as 'V0.7.1'. Also what the 「seen」 mark remembers. */
  readonly version: string;
  readonly date: string;
  readonly title: string;
  /** One or two sentences on why the version exists. */
  readonly summary: string;
  readonly sections: readonly DevLogSection[];
}

/** The dev log text of one version, read from the message catalogs (`devlog.<slug>.…`; section/item counts in `shape`). */
function entry(slug: string, version: string, date: string, shape: readonly number[]): DevLogEntry {
  const key = (suffix: string): MessageKey => `devlog.${slug}.${suffix}` as MessageKey;
  return {
    version,
    date,
    title: t(key('title')),
    summary: t(key('summary')),
    sections: shape.map((items, s) => ({
      title: t(key(`s${s + 1}.title`)),
      items: Array.from({ length: items }, (_, i) => t(key(`s${s + 1}.i${i + 1}`))),
    })),
  };
}

export const DEV_LOG: readonly DevLogEntry[] = [
  entry('v08', 'V0.8', '2026-11-29', [4, 3, 4, 7]),
  entry('v071', 'V0.7.1', '2026-11-08', [5, 4, 3, 4]),
  entry('v07', 'V0.7', '2026-10-23', [4, 3, 3]),
];

/** The newest version, which the menu button's 「新」 dot compares against what this browser has seen. */
export const LATEST_VERSION: string = DEV_LOG[0]?.version ?? '';
