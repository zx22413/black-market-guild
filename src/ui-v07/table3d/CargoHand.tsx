import type { GoodId } from '../../v07/game';
import { t } from '../../i18n';
import { GOOD_LABELS } from '../labels';
import type { CargoCard } from '../table/cargoCards';
import { goodIconUrl } from './GoodIcon';
import { AlertIcon, ClockIcon, CrateIcon, WaveIcon } from './icons';
import './cargoHand.css';

// The loading step of the ship bays: one card per good along the bottom, in the role hand's layout (.dep-hand,
// .dep-card), so the cargo is loaded by pressing a card and not by hunting for a crate on the island. A click loads
// one crate (it drops onto the deck); the gold number in the corner is how many are aboard, and a click on it takes
// one off again. Small text is kept off the card: the name, the units left, and an icon only when there is something to
// warn about (spice that would spoil, a good the island makes late or never again), the sentence in its tooltip.

interface CargoHandProps {
  readonly cards: readonly CargoCard[];
  /** Nothing loaded yet: the hand breathes gold. */
  readonly todo: boolean;
  readonly onLoad: (good: GoodId) => void;
  readonly onUnload: (good: GoodId) => void;
}

const restockTitle = (restock: number): string => (restock === 0 ? t('invest.cargo.neverAgain') : t('invest.cargo.restock', { count: restock }));

export function CargoHand({ cards, todo, onLoad, onUnload }: CargoHandProps) {
  return (
    <div className={`dep-hand cargo-hand ${todo ? 'todo' : ''}`}>
      {cards.map((c) => (
        <button
          key={c.good}
          type="button"
          className={`dep-card cargo-card good-${c.good} ${c.loadable ? '' : 'off'} ${c.loaded > 0 ? 'has' : ''}`}
          data-cargo-card={c.good}
          data-loaded={c.loaded}
          aria-disabled={!c.loadable}
          title={c.reason ?? t('invest.cargo.load', { good: GOOD_LABELS[c.good] })}
          onClick={() => c.loadable && onLoad(c.good)}
        >
          {c.spoils ? (
            <span className="cargo-flag warn" data-restock={c.good} title={t('invest.cargo.spoilsTitle')} role="img" aria-label={t('invest.cargo.spoils')}>
              <AlertIcon />
            </span>
          ) : c.restock !== null ? (
            <span className="cargo-flag" data-restock={c.good} title={restockTitle(c.restock)} role="img" aria-label={restockTitle(c.restock)}>
              <ClockIcon />
              {c.restock === 0 ? '–' : c.restock}
            </span>
          ) : null}
          {c.loaded > 0 && (
            <span
              className="cargo-aboard"
              role="button"
              tabIndex={0}
              title={t('invest.cargo.aboard', { count: c.loaded })}
              aria-label={t('invest.cargo.unload', { good: GOOD_LABELS[c.good] })}
              onClick={(e) => {
                e.stopPropagation();
                onUnload(c.good);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  e.stopPropagation();
                  onUnload(c.good);
                }
              }}
            >
              {c.loaded}
            </span>
          )}
          <span className="dep-ic">
            <img src={goodIconUrl(c.good)} alt="" />
          </span>
          <b>{GOOD_LABELS[c.good]}</b>
          <span className="dep-fee cargo-left" title={t('invest.cargo.left', { count: c.left })}>
            <CrateIcon />
            {c.left}
            {c.made > 0 && <em className="cargo-new">+{c.made}</em>}
            {c.swept > 0 && (
              <em className="tide-swept" title={t('invest.tide.sweepTitle', { count: c.swept })} aria-label={t('invest.cargo.swept', { count: c.swept })}>
                <WaveIcon />−{c.swept}
              </em>
            )}
          </span>
        </button>
      ))}
    </div>
  );
}
