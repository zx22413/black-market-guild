import { useEffect, useState } from 'react';
import { joinList, t } from '../../i18n';
import { FeedbackBox } from '../analytics/FeedbackBox';
import type { MatchMode } from '../analytics/matchStats';
import type React from 'react';
import { soundEngine } from '../audio/soundEngine';
import { useSoundOnce } from '../audio/useUiSounds';
import type { PlayerId } from '../../v07/game';
import { BUILDING_LABELS, wealthRuleText } from '../labels';
import type { ResultRow } from './resultModel';

// The end of the match (§3, §13) as a full-screen card over the dimmed table. Places are revealed
// from last to first; each row adds up its total wealth in front of you — cash, plus every
// building at half its cash cost — and says how a tie was broken. A small line shows each
// guild's cash after every round.

/** One place every this many ms, last place first; the winner gets a longer pause before it. */
const ROW_MS = 1300;
/** The result track's fade-in starts as the victory horns (sfx-match-end-horn, 4.8 s) ring out. */
const RESULT_MUSIC_MS = 3600;
const WINNER_PAUSE_MS = 700;
const COUNT_MS = 700;

/**
 * The accents of the closing flourish (`sfx-result-open.ogg`, played as the card pops up), in ms:
 * the card bumps on the first two, and on the last, the final chord, the title glows and a burst of
 * gold goes off behind the card.
 */
export const FLOURISH_MS = { first: 460, second: 840, chord: 1300 } as const;
const FLOURISH_STYLE = {
  '--flourish-1': `${FLOURISH_MS.first}ms`,
  '--flourish-2': `${FLOURISH_MS.second}ms`,
  '--flourish-chord': `${FLOURISH_MS.chord}ms`,
} as React.CSSProperties;
/**
 * The confetti fired as the winner is announced, from cannons at both bottom corners: how far each
 * piece flies across (vw) and up (vh), its fall, timing, color and flutter. Laid out from its index
 * (no randomness), so it is the same every time.
 */
const CONFETTI_COLORS = ['#ffd25a', '#e8483b', '#2fb5a3', '#f4ead2', '#4f8de0', '#f08a3c'];
const CONFETTI = Array.from({ length: 72 }, (_, i) => {
  const k = (i * 37) % 72;
  const fromLeft = i % 2 === 0;
  const across = 12 + ((k * 7) % 46);
  return {
    left: fromLeft,
    dx: fromLeft ? across : -across,
    up: 48 + ((k * 13) % 38),
    seconds: 2.6 + ((k * 11) % 10) / 10,
    delay: ((k * 5) % 9) * 0.03,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length]!,
    strip: i % 3 !== 0,
    spin: (k % 2 ? 1 : -1) * (540 + ((k * 17) % 540)),
  };
});

/** The burst's sparks: where each flies to (fractions of the spark distance). */
const SPARKS = Array.from({ length: 16 }, (_, i) => {
  const a = (i / 16) * Math.PI * 2 + 0.2;
  const r = i % 2 ? 0.75 : 1;
  return { dx: Math.cos(a) * r, dy: Math.sin(a) * r };
});

/**
 * What the card offers after the reveal besides going back to the menu: play again at once
 * (single player, or the host of an online room), or wait for the host to (online guests).
 */
/**
 * The result card's way on: play again now (and, after a single-player match, invite a friend into
 * a new online room), or wait for an online room's host.
 */
export type Rematch =
  | { readonly kind: 'now'; readonly onRematch: () => void; readonly onInvite?: () => void }
  | { readonly kind: 'host-decides' };

function useCountUp(target: number, running: boolean): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - start) / COUNT_MS);
      setValue(Math.round(target * (1 - (1 - k) ** 3)));
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, running]);
  return running ? value : 0;
}

/** Cash after each round as a tiny line; the dot marks the last round. */
function Sparkline({ values, color }: { readonly values: readonly number[]; readonly color: string }) {
  if (values.length < 2) return null;
  const w = 96;
  const h = 26;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const y = (v: number) => (max === min ? h / 2 : h - 3 - ((v - min) / (max - min)) * (h - 6));
  const x = (i: number) => 3 + (i / (values.length - 1)) * (w - 6);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(' ');
  return (
    <svg className="result-spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-label={t('resolve.result.cashByRound', { values: joinList(values.map(String)) })}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1]!)} r="3" fill={color} />
    </svg>
  );
}

function Row({ row, shown, name, color, isViewer }: { readonly row: ResultRow; readonly shown: boolean; readonly name: string; readonly color: string; readonly isViewer: boolean }) {
  const wealth = useCountUp(row.wealth, shown);
  return (
    <li className={`result-row ${shown ? 'in' : ''} ${row.winner ? 'winner' : ''} ${isViewer ? 'mine' : ''}`} style={{ borderColor: color }}>
      <span className="result-rank">{shown ? row.rank : '?'}</span>
      <span className="result-name">
        <b>{shown ? name : '…'}</b>
        {shown && <Sparkline values={row.cashByRound} color={color} />}
      </span>
      {shown && (
        <span className="result-sum">
          <span>{t('resolve.result.cash', { cash: row.cash })}</span>
          {row.buildings.map((b) => (
            <span key={b.id}>
              {t('resolve.result.plus', { name: BUILDING_LABELS[b.id], value: b.value })}
            </span>
          ))}
          {row.tieBreak === 'cash' && <small>{t('resolve.result.tieCash')}</small>}
          {row.tieBreak === 'shared' && <small>{t('resolve.result.tieShared')}</small>}
        </span>
      )}
      <span className="result-wealth">{shown ? `${wealth} G` : ''}</span>
      {shown && row.winner && <span className="result-stamp">{t('resolve.result.victory')}</span>}
    </li>
  );
}

export interface ResultCardProps {
  readonly rows: readonly ResultRow[];
  readonly nameOf: (id: PlayerId) => string;
  readonly colorOf: (id: PlayerId) => string;
  /** Highlighted as 「你」; null on a hot-seat table (everyone is looking). */
  readonly viewer: PlayerId | null;
  /** Rounds in the match (§3). */
  readonly rounds: number;
  /** Back to the main menu. */
  readonly onRestart: () => void;
  readonly rematch?: Rematch | undefined;
  /** Asks 「這局好玩嗎？」 under the standings (FeedbackBox); left out where nobody should be asked. */
  readonly feedbackMode?: MatchMode | undefined;
}

export function ResultCard({ rows, nameOf, colorOf, viewer, rounds, onRestart, rematch, feedbackMode }: ResultCardProps) {
  // Reveal from the last row up; the winner(s) last, after a pause.
  const [revealed, setRevealed] = useState(0);
  useEffect(() => {
    if (revealed >= rows.length) return;
    const nextIsWinner = rows[rows.length - 1 - revealed]?.winner ?? false;
    const timer = setTimeout(() => setRevealed((n) => n + 1), revealed === 0 ? 600 : ROW_MS + (nextIsWinner ? WINNER_PAUSE_MS : 0));
    return () => clearTimeout(timer);
  }, [revealed, rows]);
  const done = revealed >= rows.length;
  // The card pops up on a steel-drum flourish: the match is over.
  useSoundOnce('result-open');
  // The winner is out: the victory horns.
  useEffect(() => {
    if (done) soundEngine.playSfx('match-end-horn');
  }, [done]);
  // As the horns die away the result track comes in under the standings, and loops until the table is left.
  useEffect(() => {
    if (!done) return undefined;
    const timer = setTimeout(() => soundEngine.playResult(true), RESULT_MUSIC_MS);
    return () => {
      clearTimeout(timer);
      soundEngine.playResult(false);
    };
  }, [done]);
  const winners = rows.filter((r) => r.winner).map((r) => (r.playerId === viewer ? t('resolve.you') : nameOf(r.playerId)));

  return (
    <div className="beat-backdrop result-backdrop" role="dialog" aria-modal="true" aria-label={t('resolve.result.final')} onClick={() => setRevealed(rows.length)} style={FLOURISH_STYLE}>
      <div className="flourish-burst" aria-hidden="true">
        {SPARKS.map((p, i) => (
          <i key={i} style={{ '--dx': p.dx, '--dy': p.dy } as React.CSSProperties} />
        ))}
      </div>
      {done && (
        <div className="confetti" aria-hidden="true">
          {CONFETTI.map((c, i) => (
            <span
              key={i}
              className={c.left ? 'from-left' : 'from-right'}
              style={{ '--dx': `${c.dx}vw`, '--up': `${c.up}vh`, '--t': `${c.seconds}s`, '--delay': `${c.delay}s` } as React.CSSProperties}
            >
              <i className={c.strip ? 'strip' : ''} style={{ background: c.color, '--spin': `${c.spin}deg` } as React.CSSProperties} />
            </span>
          ))}
        </div>
      )}
      <div className="beat-card result" onClick={(e) => e.stopPropagation()}>
        <header className="beat-head">
          <span>{t('resolve.result.over', { round: rounds })}</span>
          <strong>{done ? t('resolve.result.wins', { names: joinList(winners), count: winners.length }) : t('resolve.result.final')}</strong>
        </header>
        <p className="result-rule">{wealthRuleText()}</p>
        <ol className="result-rows">
          {rows.map((row, i) => (
            <Row
              key={row.playerId}
              row={row}
              shown={rows.length - 1 - i < revealed}
              name={row.playerId === viewer ? t('resolve.you') : nameOf(row.playerId)}
              color={colorOf(row.playerId)}
              isViewer={row.playerId === viewer}
            />
          ))}
        </ol>
        {done && feedbackMode && <FeedbackBox mode={feedbackMode} />}
        <footer className="beat-foot">
          {!done && (
            <button type="button" onClick={() => setRevealed(rows.length)}>
              {t('resolve.result.revealAll')}
            </button>
          )}
          {done && rematch?.kind === 'host-decides' && <span className="result-wait">{t('resolve.result.waitHost')}</span>}
          {done && (
            <button type="button" className={rematch?.kind === 'now' ? '' : 'primary'} onClick={onRestart}>
              {t('resolve.result.menu')}
            </button>
          )}
          {done && rematch?.kind === 'now' && rematch.onInvite && (
            <button type="button" onClick={rematch.onInvite}>
              {t('resolve.result.invite')}
            </button>
          )}
          {done && rematch?.kind === 'now' && (
            <button type="button" className="primary" onClick={rematch.onRematch}>
              {t('resolve.result.again')}
            </button>
          )}
        </footer>
      </div>
    </div>
  );
}
