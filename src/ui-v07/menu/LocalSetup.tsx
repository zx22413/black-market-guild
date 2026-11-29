import { useState, type CSSProperties } from 'react';
import { labels, t } from '../../i18n';
import { BOT_STRATEGIES, type BotStrategy } from '../../v07/bots';
import type { SeatConfig } from '../../v07/match';
import { PLAYER_COLORS } from '../../ui/scene/tableModel';
import type { SessionOptions } from '../session/gameSession';

// Seat drafts and presets for a match on this device; the seat list is folded away under 「調整座位」.

const STRATEGY_LABELS = labels<BotStrategy>('menu.setup.strategy', ['random', 'balanced', 'cautious', 'aggressive', 'builder']);

const botNames = (): readonly string[] => [t('menu.setup.bot1'), t('menu.setup.bot2'), t('menu.setup.bot3'), t('menu.setup.bot4')];

interface SeatDraft {
  readonly kind: 'local-human' | 'bot';
  readonly name: string;
  readonly strategy: BotStrategy;
}

const human = (name: string): SeatDraft => ({ kind: 'local-human', name, strategy: 'balanced' });
const bot = (i: number, strategy: BotStrategy = 'balanced'): SeatDraft => ({ kind: 'bot', name: botNames()[i] ?? `Bot ${i + 1}`, strategy });

const presets = (): readonly { readonly id: string; readonly label: string; readonly note: string; readonly seats: readonly SeatDraft[] }[] => [
  { id: 'solo', label: t('menu.setup.preset.solo'), note: t('menu.setup.preset.solo.note'), seats: [human(t('menu.setup.you')), bot(1), bot(2, 'aggressive'), bot(3, 'builder')] },
  {
    id: 'hotseat',
    label: t('menu.setup.preset.hotseat'),
    note: t('menu.setup.preset.hotseat.note'),
    seats: [human(t('menu.setup.player1')), human(t('menu.setup.player2')), human(t('menu.setup.player3')), human(t('menu.setup.player4'))],
  },
  { id: 'watch', label: t('menu.setup.preset.watch'), note: t('menu.setup.preset.watch.note'), seats: [bot(0), bot(1, 'cautious'), bot(2, 'aggressive'), bot(3, 'builder')] },
];

const randomSeed = (): number => crypto.getRandomValues(new Uint32Array(1))[0]! >>> 1;

function toSeatConfig(seat: SeatDraft, i: number): SeatConfig {
  const name = seat.name.trim() || t('menu.setup.player', { n: i + 1 });
  return seat.kind === 'bot' ? { kind: 'bot', name, strategy: seat.strategy } : { kind: 'local-human', name };
}

interface LocalSetupProps {
  readonly onStart: (options: SessionOptions) => void;
  readonly onBack: () => void;
}

/** Single player and hot seat: pick a preset, adjust the seats if you like, start. */
export function LocalSetup({ onStart, onBack }: LocalSetupProps) {
  const [list] = useState(presets);
  const [preset, setPreset] = useState(0);
  const [seats, setSeats] = useState<readonly SeatDraft[]>(list[0]!.seats);
  const [seed, setSeed] = useState(randomSeed);

  return (
    <main className="menu-panel menu-page">
      <h2>{t('menu.setup.title')}</h2>
      <div className="menu-presets" role="radiogroup" aria-label={t('menu.setup.modeAria')}>
        {list.map((p, i) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={preset === i}
            className={`menu-preset ${preset === i ? 'on' : ''}`}
            onClick={() => {
              setPreset(i);
              setSeats(p.seats);
            }}
          >
            <strong>{p.label}</strong>
            <small>{p.note}</small>
          </button>
        ))}
      </div>

      <details className="menu-more">
        <summary>{t('menu.setup.seats')}</summary>
        <SeatList seats={seats} onChange={setSeats} />
        <label className="menu-seed">
          Seed
          <input type="number" value={seed} onChange={(e) => setSeed(Number.parseInt(e.target.value, 10) || 0)} />
          <button type="button" className="menu-small" onClick={() => setSeed(randomSeed())}>
            {t('menu.setup.random')}
          </button>
        </label>
      </details>

      <div className="menu-foot">
        <button type="button" className="menu-small" onClick={onBack}>
          {t('menu.setup.back')}
        </button>
        <button type="button" className="menu-go" onClick={() => onStart({ seed, seats: seats.map(toSeatConfig) })}>
          {t('menu.setup.start')}
        </button>
      </div>
    </main>
  );
}

function SeatList({ seats, onChange }: { readonly seats: readonly SeatDraft[]; readonly onChange: (seats: readonly SeatDraft[]) => void }) {
  const update = (index: number, patch: Partial<SeatDraft>) => onChange(seats.map((s, i) => (i === index ? { ...s, ...patch } : s)));
  return (
    <ol className="menu-seat-list">
      {seats.map((seat, i) => (
        <li key={i} className="menu-seat-row" style={{ '--seat': PLAYER_COLORS[i % PLAYER_COLORS.length] } as CSSProperties}>
          <span className="menu-seat-no">{i + 1}P</span>
          <div className="menu-kind" role="radiogroup" aria-label={t('menu.setup.seatTypeAria', { n: i + 1 })}>
            {(['local-human', 'bot'] as const).map((kind) => (
              <button key={kind} type="button" role="radio" aria-checked={seat.kind === kind} className={seat.kind === kind ? 'on' : ''} onClick={() => update(i, { kind })}>
                {kind === 'bot' ? t('menu.setup.bot') : t('menu.setup.human')}
              </button>
            ))}
          </div>
          {seat.kind === 'bot' && (
            <select aria-label={t('menu.setup.styleAria')} value={seat.strategy} onChange={(e) => update(i, { strategy: e.target.value as BotStrategy })}>
              {BOT_STRATEGIES.map((s) => (
                <option key={s} value={s}>
                  {STRATEGY_LABELS[s]}
                </option>
              ))}
            </select>
          )}
          <input value={seat.name} maxLength={12} placeholder={t('menu.setup.namePlaceholder')} onChange={(e) => update(i, { name: e.target.value })} />
        </li>
      ))}
    </ol>
  );
}
