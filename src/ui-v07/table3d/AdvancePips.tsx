import { t } from '../../i18n';
import { useRules } from './rulesContext';
import { advanceCards, type TideStatus } from './tideModel';
import './advancePips.css';

// The event deck's two advance cards as two pips under the round label (game-design.md §12.1): 暗潮將至 lights the
// first, 最後的大市集 the second, so the table shows how far the match has come without a round count (its length is
// not known in advance). A tap (or hover, or focus) names the two cards and when each came up or can come up.

export function AdvancePips({ status }: { readonly status: TideStatus }) {
  const cards = advanceCards(useRules(), status);
  const drawn = cards.filter((c) => c.drawn).length;
  return (
    <span className="advance-pips" data-focus="pips" tabIndex={0} aria-label={t('resolve.advance.aria', { drawn, total: cards.length, lines: cards.map((c) => t('resolve.advance.line', { title: c.title, line: c.line })).join(t('resolve.sentence.sep')) })}>
      {cards.map((c) => (
        // Keyed by its state, so a pip pops once when its card comes up.
        <i key={`${c.id}-${c.drawn}`} className={`advance-pip ${c.id} ${c.drawn ? 'on' : ''}`} aria-hidden="true" />
      ))}
      <span className="advance-tip" aria-hidden="true">
        <b>{t('resolve.advance.count', { drawn, total: cards.length })}</b>
        {cards.map((c) => (
          <span key={c.id} className={c.drawn ? 'on' : ''}>
            {t('resolve.advance.line', { title: c.title, line: c.line })}
          </span>
        ))}
      </span>
    </span>
  );
}
