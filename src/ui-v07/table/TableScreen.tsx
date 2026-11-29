import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { joinList, labels, t } from '../../i18n';
import { RULES_CURRENT, type Goods, type IslandId, type PlayerId, type ShipId } from '../../v07/game';
import { ISLAND_LABELS, VOYAGE_EVENT_LABELS, VOYAGE_EVENT_TEXT } from '../labels';
import { eventLine } from '../log';
import type { GameSession } from '../session/gameSession';
import { usePlayback } from '../session/usePlayback';
import { DeployForm } from './DeployForm';
import { InvestForm } from './InvestForm';
import { IslandForm } from './IslandForm';
import { MarketPanel } from './MarketPanel';
import { PlayersPanel } from './PlayersPanel';
import { ResultPanel } from './ResultPanel';
import { ShipsPanel } from './ShipsPanel';
import { Card } from './parts';
import type { FormProps } from './forms';

const PHASE_LABELS = labels('shared.phase', ['island-choice', 'invest', 'role-deployment'] as const);

interface TableScreenProps {
  readonly session: GameSession;
  readonly onExit: () => void;
}

/**
 * The playable table, first version: plain panels (market, warehouses, ships) and one decision
 * panel. The tabletop scene replaces the panels in later sub-stages (docs/v07-migration-plan.md 5c).
 */
export function TableScreen({ session, onExit }: TableScreenProps) {
  const playback = usePlayback(session);
  const { snapshot, board, played, request, view, activeView, holding, caughtUp } = playback;
  const [logOpen, setLogOpen] = useState(false);
  const actRef = useRef<HTMLElement>(null);

  const order = useMemo(() => snapshot.players.map((p) => p.id), [snapshot.players]);
  const names = useMemo(() => new Map(snapshot.players.map((p) => [p.id, p.name])), [snapshot.players]);
  const nameOf = useCallback((id: PlayerId) => names.get(id) ?? id, [names]);
  const viewerId = view?.playerId ?? null;

  // Only the visible seat's own cargo (private, §4); hot-seat hides it between turns (view is null).
  const myCargo = useMemo(() => {
    const cargo: Record<ShipId, Goods> = {};
    for (const s of view?.ships ?? []) if (s.owner === view?.playerId && s.cargo) cargo[s.id] = s.cargo;
    for (const e of playback.privateNotes) if (e.type === 'cargo-loaded') cargo[e.shipId] = e.cargo;
    return cargo;
  }, [view, playback.privateNotes]);

  const shipOwnerName = useCallback(
    (id: ShipId) => {
      const ship = played.flatMap((e) => (e.type === 'ships-launched' ? e.ships : [])).find((s) => s.id === id);
      return ship ? t('shared.ship.of', { name: nameOf(ship.owner) }) : id;
    },
    [played, nameOf],
  );
  const logLines = useMemo(
    () => played.flatMap((e) => eventLine(e, { nameOf, shipOf: shipOwnerName })?.split('\n') ?? []),
    [played, nameOf, shipOwnerName],
  );

  // A new decision brings the player back to the top of the decision panel (phones scroll a lot).
  const requestId = request?.id;
  useEffect(() => {
    actRef.current?.scrollTo?.({ top: 0 });
  }, [requestId]);

  const phase = request && activeView ? request.context.decision.phase : null;
  const formProps: FormProps | null =
    request && activeView ? { context: request.context, nameOf, onSubmit: playback.submit } : null;
  const waitingNames = playback.waiting.map(nameOf);

  return (
    <div className="v7-table">
      <header className="v7-top">
        <div className="v7-title">
          <strong>{board.round === 0 ? PHASE_LABELS['island-choice'] : t('shared.table.round', { round: board.round, total: RULES_CURRENT.rounds })}</strong>
          {phase && <span className="v7-phase">{PHASE_LABELS[phase]}</span>}
        </div>
        {board.voyageEvent && (
          <span className="v7-event" title={VOYAGE_EVENT_TEXT[board.voyageEvent]}>
            {t('shared.table.event', { label: VOYAGE_EVENT_LABELS[board.voyageEvent], text: VOYAGE_EVENT_TEXT[board.voyageEvent] })}
          </span>
        )}
        <div className="v7-top-actions">
          {!caughtUp && !holding && (
            <button className="v7-btn" onClick={playback.skip}>
              {t('shared.table.skip')}
            </button>
          )}
          <button className="v7-btn" aria-expanded={logOpen} onClick={() => setLogOpen(!logOpen)}>
            {t('shared.table.log')}
          </button>
          <button className="v7-btn" onClick={onExit}>
            {t('shared.table.leave')}
          </button>
        </div>
      </header>

      {board.round > 0 && <MarketPanel prices={board.prices} demand={board.demand} settlement={board.settlement} compact />}

      <div className="v7-body">
        <aside className="v7-info">
          <Card title={t('shared.table.guilds')}>
            <PlayersPanel board={board} order={order} nameOf={nameOf} viewerId={viewerId} waiting={playback.waiting} />
          </Card>
          {board.round > 0 && (
            <Card title={t('shared.table.ships')}>
              <ShipsPanel board={board} nameOf={nameOf} myCargo={myCargo} viewerId={viewerId} />
            </Card>
          )}
        </aside>

        <main className="v7-act" ref={actRef}>
          {holding && (
            <Card title={t('shared.table.roundEnd', { round: board.round })}>
              <p className="v7-muted">{t('shared.table.roundEndText')}</p>
              <button className="v7-primary" onClick={playback.release}>
                {t('shared.table.next')}
              </button>
            </Card>
          )}

          {request && activeView && formProps && (
            <Card title={viewerId ? t('shared.table.phaseWho', { phase: PHASE_LABELS[request.context.decision.phase], name: nameOf(viewerId) }) : PHASE_LABELS[request.context.decision.phase]}>
              {phase === 'island-choice' && <IslandForm key={request.id} {...formProps} />}
              {phase === 'invest' && <InvestForm key={request.id} {...formProps} />}
              {phase === 'role-deployment' && <DeployForm key={request.id} {...formProps} />}
            </Card>
          )}

          {caughtUp && !request && snapshot.status === 'running' && !playback.handoffTo && (
            <Card title={t('shared.table.waiting')}>
              <p className="v7-muted">{waitingNames.length > 0 ? t('shared.table.waitingFor', { names: joinList(waitingNames) }) : t('shared.table.settling')}</p>
            </Card>
          )}

          {!caughtUp && !holding && <p className="v7-muted v7-playing">{t('shared.table.playing')}</p>}

          {view && (
            <Card title={t('shared.table.private')} className="v7-private">
              <PrivateNotes view={view} island={board.players[view.playerId]?.island ?? null} notes={playback.privateNotes} nameOf={nameOf} />
            </Card>
          )}

          {caughtUp && snapshot.result && <ResultPanel result={snapshot.result} nameOf={nameOf} onRestart={onExit} />}
          {snapshot.error && <p className="v7-error">{t('shared.table.error', { error: snapshot.error })}</p>}
        </main>
      </div>

      {logOpen && (
        <aside className="v7-log" aria-label={t('shared.table.log')}>
          <button className="v7-btn close" onClick={() => setLogOpen(false)}>
            {t('shared.table.close')}
          </button>
          <ol>
            {logLines.map((line, i) => (
              <li key={i} className={line.startsWith('──') ? 'round' : ''}>
                {line}
              </li>
            ))}
          </ol>
        </aside>
      )}

      {playback.handoffTo && (
        <div className="v7-handoff">
          <div>
            <p>{t('shared.table.handTo')}</p>
            <h1>{nameOf(playback.handoffTo)}</h1>
            <p className="v7-muted">{t('shared.table.noPeek')}</p>
            <button className="v7-primary" onClick={playback.confirmHandoff}>
              {t('shared.table.imReady', { name: nameOf(playback.handoffTo) })}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function PrivateNotes({
  view,
  island,
  notes,
  nameOf,
}: {
  readonly view: NonNullable<ReturnType<typeof usePlayback>['view']>;
  readonly island: IslandId | null;
  readonly notes: ReturnType<typeof usePlayback>['privateNotes'];
  readonly nameOf: (id: PlayerId) => string;
}) {
  return (
    <div className="v7-private-body">
      <p>
        {t('shared.table.yourIsland')}<b>{island ? ISLAND_LABELS[island] : t('shared.table.noIsland')}</b>
      </p>
      <p className="v7-muted">{t('shared.table.yourCargo')}</p>
    </div>
  );
}
