import { useEffect, useRef, useState } from 'react';
import { joinList, t } from '../../i18n';
import { soundEngine } from '../audio/soundEngine';
import { FAST_TICK_SECONDS, TICK_SECONDS, TIMEOUT_DEFAULT, URGENT_SECONDS, clockText } from './clockText';
import type { OnlineClient, OnlineState } from './onlineClient';
import './matchClock.css';

// The online match's own layer over the table (docs/game-design.md §15): the countdown of your
// decision, a notice when your time ran out, the takeover banner with 「取消託管」, and who else a
// bot is playing for. The table itself does not know about timers.

const TOAST_MS = 6000;

/** Seconds left until `deadline`, refreshed four times a second; null without one. */
function useSecondsLeft(deadline: number | null): number | null {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (deadline === null) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [deadline]);
  return deadline === null ? null : (deadline - now) / 1000;
}

/** One tick per second in the last seconds; faster at the very end. */
function useTicks(secondsLeft: number | null): void {
  const last = useRef<number | null>(null);
  const whole = secondsLeft === null ? null : Math.ceil(secondsLeft);
  useEffect(() => {
    const before = last.current;
    last.current = whole;
    if (whole === null || before === null || whole === before || whole <= 0 || whole > TICK_SECONDS) return;
    soundEngine.playSfx('ui-tick', whole <= FAST_TICK_SECONDS ? 1.25 : 1);
  }, [whole]);
}

/** The newest timeout notice, shown for a few seconds. */
function useTimeoutToast(lastTimeout: OnlineState['lastTimeout']): OnlineState['lastTimeout'] {
  const [shown, setShown] = useState<OnlineState['lastTimeout']>(null);
  useEffect(() => {
    if (lastTimeout === null) return;
    setShown(lastTimeout);
    const timer = setTimeout(() => setShown(null), TOAST_MS);
    return () => clearTimeout(timer);
  }, [lastTimeout]);
  return shown;
}

/** Seconds left for each seat's public deadline, refreshed four times a second while any runs. */
function useSeatSeconds(deadlines: OnlineState['seatDeadlines']): Readonly<Record<string, number | null>> {
  const [now, setNow] = useState(() => Date.now());
  const running = Object.values(deadlines).some((d) => d !== null);
  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, [running]);
  return Object.fromEntries(Object.entries(deadlines).map(([seat, d]) => [seat, d === null ? null : (d - now) / 1000]));
}

interface MatchClockProps {
  readonly state: OnlineState;
  readonly client: OnlineClient;
  /** The table is still replaying a round that is already decided: the room's clocks are for the next decision, so they stay hidden. */
  readonly replaying?: boolean;
}

export function MatchClock({ state, client, replaying = false }: MatchClockProps) {
  const match = state.room?.match ?? null;
  const running = match !== null && match.result === null && match.error === null;
  const request = running ? (match.requests[0] ?? null) : null;
  const deadline = request ? (state.deadlines[request.id] ?? null) : null;
  const secondsLeft = useSecondsLeft(deadline);
  useTicks(secondsLeft);
  const seatSeconds = useSeatSeconds(state.seatDeadlines);
  const toast = useTimeoutToast(state.lastTimeout);
  if (!match || !running) return null;

  const you = match.you;
  const takenOver = you !== null && match.takeover.includes(you);
  const others = match.players.filter((p) => p.id !== you && match.takeover.includes(p.id));
  // Other people still deciding (§15.1): time left, or 等待中 before their clock starts, or 暫停.
  const deciding = match.clocks.filter((c) => c.seat !== you && !match.takeover.includes(c.seat));
  const nameOf = (seat: string) => match.players.find((p) => p.id === seat)?.name ?? seat;
  return (
    <div className="mc-layer">
      {takenOver && (
        <div className="mc-takeover" role="status">
          <span>{t('online.takeover.you')}</span>
          <button type="button" className="mc-resume" onClick={() => client.resume()}>
            {t('online.takeover.resume')}
          </button>
        </div>
      )}
      {match.paused && (
        <div className="mc-others" role="status">
          {t(state.room?.spectating ? 'online.paused.spectating' : 'online.paused')}
        </div>
      )}
      {others.length > 0 && <div className="mc-others">{t('online.takeover.others', { names: joinList(others.map((p) => p.name)) })}</div>}
      {deciding.length > 0 && !replaying && (
        <ul className="mc-waits" aria-label={t('online.clock.others')}>
          {deciding.map((c) => {
            const left = seatSeconds[c.seat] ?? null;
            return (
              <li key={c.seat} className={left !== null && left <= URGENT_SECONDS ? 'urgent' : ''}>
                <span>{nameOf(c.seat)}</span>
                <span className="mc-wait-time">{match.paused ? t('online.clock.paused') : left === null ? t('online.clock.waiting') : clockText(left)}</span>
              </li>
            );
          })}
        </ul>
      )}
      {secondsLeft !== null && !takenOver && (
        <div className={`mc-clock ${secondsLeft <= URGENT_SECONDS ? 'urgent' : ''}`} role="timer" aria-label={t('online.clock.label')}>
          {clockText(secondsLeft)}
        </div>
      )}
      {toast && !takenOver && (
        <div className="mc-toast" role="alert">
          <strong>{t('online.toast.title', { action: TIMEOUT_DEFAULT[toast.phase] })}</strong>
          <span>{t('online.toast.note')}</span>
        </div>
      )}
    </div>
  );
}
