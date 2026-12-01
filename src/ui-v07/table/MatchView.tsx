import { useMatchAnalytics } from '../analytics/useMatchAnalytics';
import { t } from '../../i18n';
import type { GameSession } from '../session/gameSession';
import { useOnDemand } from '../onDemand';
import { table3DCode } from '../table3d/loadTable3D';
import type { Rematch } from '../table3d/ResultCard';
import { webglSupported } from '../webgl';
import { SceneGuard, WebGLNotice } from '../WebGLNotice';
import { TableScreen } from './TableScreen';

// The match screen: the 3D table (loaded on demand, it is the heavy part of the app), or the plain
// panel version with ?ui=panel — kept as a fallback (phones, debugging) until the 3D table also
// covers phone layouts.

const panelUi = (): boolean => new URLSearchParams(location.search).get('ui') === 'panel';

const LOADING_STYLE = { position: 'fixed', inset: 0, display: 'grid', placeItems: 'center', background: '#10242b', color: '#f1ead8', fontSize: 18, letterSpacing: '0.1em' } as const;

interface MatchViewProps {
  readonly session: GameSession;
  readonly onExit: () => void;
  readonly rematch?: Rematch | undefined;
  /** Online rooms: the resolution's presses go on by themselves after this many seconds. */
  readonly autoAdvanceSeconds?: number;
  /** Online spectator stand: the table plays itself, with no presses to wait for and nothing counted. */
  readonly spectator?: boolean;
  /** Online: told while the table still replays a round the room has already decided. */
  readonly onReplaying?: (replaying: boolean) => void;
  /** A local match just started here: play every round from the first (Table3DScreen's `fromStart`). */
  readonly fromStart?: boolean;
}

export function MatchView({ session, onExit, rematch, autoAdvanceSeconds, spectator = false, onReplaying, fromStart = false }: MatchViewProps) {
  const { onReady } = useMatchAnalytics(session, !spectator);
  const Table3DScreen = useOnDemand(table3DCode);
  if (panelUi()) return <TableScreen session={session} onExit={onExit} />;
  if (!webglSupported()) return <WebGLNotice onExit={onExit} />;
  if (!Table3DScreen) return <div style={LOADING_STYLE}>{t('shared.match.loading')}</div>;
  return (
    <SceneGuard fallback={<WebGLNotice onExit={onExit} />}>
      <Table3DScreen session={session} onExit={onExit} rematch={rematch} onReady={onReady} spectator={spectator} fromStart={fromStart} {...(onReplaying === undefined ? {} : { onReplaying })} {...(autoAdvanceSeconds === undefined ? {} : { autoAdvanceSeconds })} />
    </SceneGuard>
  );
}
