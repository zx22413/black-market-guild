import { Fragment, useEffect, useRef } from 'react';
import { marketSound } from '../audio/marketSounds';
import { useSoundOnce } from '../audio/useUiSounds';
import { soundEngine } from '../audio/soundEngine';
import type React from 'react';
import { t } from '../../i18n';
import { RULES_CURRENT } from '../../v07/game';
import { GOOD_LABELS, stepLabel } from '../labels';
import { GoodIcon } from './GoodIcon';
import { Flow, TrendIcon } from './icons';
import type { MarketRow } from './settlementModel';

// The market beat (docs/ui/v07-event-presentation.md §1.7), pinned at the harbor: one good per
// row, appearing one by one — demand (with the brokers' shift), what arrived, and the price move.
// Arrived more than demand: down; fewer: up; equal: unchanged (§7.3). Spice moves two steps.

const CELLS = Array.from({ length: RULES_CURRENT.price.steps }, (_, i) => i);
/** Time one price step takes to climb, and the wait before the climb starts (see .mk-scale in beat.css). */
const STEP_MS = 260;
const START_MS = 200;
/** 軍火查緝: the stamp lands this long after the arms price has settled. */
const SEIZED_MS = 350;

/**
 * The price track as a ruler (§7.1): the old price is filled, then the marker climbs (or falls)
 * the ruler one step at a time, the cells it passes lighting up (or draining) as it goes.
 */
function PriceScale({ before, after }: { readonly before: number; readonly after: number }) {
  const moves = Math.abs(after - before);
  const up = after > before;
  const style = { '--from': before, '--to': after, '--n': moves, '--step': `${STEP_MS}ms`, '--start': `${START_MS}ms` } as React.CSSProperties;
  return (
    <div className={`mk-scale ${moves === 0 ? 'still' : up ? 'rise' : 'fall'}`} style={style}>
      {CELLS.map((i) => {
        const gained = up && i > before && i <= after;
        const lost = !up && i > after && i <= before;
        const k = gained ? i - before : lost ? before - i + 1 : 0;
        return <i key={i} className={`${i <= Math.min(before, after) || lost ? 'on' : ''} ${gained ? 'gain' : ''} ${lost ? 'lose' : ''}`} style={{ animationDelay: `${START_MS + (k - 1) * STEP_MS}ms` }} />;
      })}
      <b className="mk-puck" aria-hidden="true" />
    </div>
  );
}

export function MarketCard({ rows, shown }: { readonly rows: readonly MarketRow[]; readonly shown: number }) {
  // The card comes up with a heavy plank set down, then each row sounds its price move as it shows
  // (only the last one when the card is skipped ahead).
  useSoundOnce('market-open');
  const before = useRef(0);
  useEffect(() => {
    const sound = marketSound(rows, before.current, shown);
    before.current = shown;
    if (sound) soundEngine.playSfx(sound.id, sound.rate);
  }, [rows, shown]);
  return (
    <div className="market-card" data-focus="market-card">
      <header>{t('invest.market.results')}</header>
      <table>
        <tbody>
          {rows.slice(0, shown).map((r) => {
            const move = r.after - r.before;
            const settled = START_MS + Math.abs(move) * STEP_MS;
            return (
              <Fragment key={r.good}>
              <tr className={`mk-${r.good}`}>
                <th>
                  <GoodIcon good={r.good} size="sm" /> {GOOD_LABELS[r.good]}
                </th>
                <td>
                  {t('invest.market.need', { count: r.demand })}
                </td>
                <td>{t('invest.market.arrived', { count: r.arrived })}</td>
                <td>
                  <PriceScale before={r.before} after={r.after} />
                </td>
                <td className={`mk-price ${move > 0 ? 'up' : move < 0 ? 'down' : ''}`} style={{ animationDelay: `${START_MS + Math.abs(move) * STEP_MS}ms` }}>
                  <Flow from={stepLabel(r.good, r.before)} to={<b>{stepLabel(r.good, r.after)} G</b>} /> <TrendIcon dir={move > 0 ? 1 : move < 0 ? -1 : 0} />
                </td>
              </tr>
              {/* 軍火查緝 (§7.4): stamped under the row once its price has moved; the crates go in the settlement. */}
              {(r.seized > 0 || r.covered > 0) && (
                <tr className="mk-seized" style={{ animationDelay: `${settled + SEIZED_MS}ms` }}>
                  <td colSpan={5}>
                    <b className="mk-stamp" style={{ animationDelay: `${settled + SEIZED_MS}ms` }}>{t('invest.market.inspection')}</b>
                    {r.seized > 0 && t('invest.market.seized', { count: r.seized })}
                    {r.covered > 0 && <span className="mk-covered">{r.seized > 0 && t('invest.market.gap')}{t('invest.market.covered', { count: r.covered })}</span>}
                  </td>
                </tr>
              )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
