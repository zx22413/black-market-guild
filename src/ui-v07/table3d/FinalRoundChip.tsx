// V0.8 prototype (an experiment, not rules): the last round's effect as a chip beside the voyage event's, once it is
// turned up; hover (or focus) for its lines, so the round's special rule can be looked up at any time.

import { t } from '../../i18n';

export function FinalRoundChip({ title, lines }: { readonly title: string; readonly lines: readonly string[] }) {
  return (
    <div className="event-chip final" tabIndex={0} aria-label={t('resolve.final.aria', { title, lines: lines.join(t('resolve.lines.join')) })}>
      <span className="final-flag" aria-hidden="true">⚑</span>
      <b>{title}</b>
      <span className="event-chip-tip">
        {lines.map((line) => (
          <span key={line} className="final-line">
            {line}
          </span>
        ))}
      </span>
    </div>
  );
}
