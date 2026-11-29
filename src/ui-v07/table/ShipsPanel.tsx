import { labels, t } from '../../i18n';
import { ROLE_IDS, type Deployment, type Goods, type PlayerId, type ShipId } from '../../v07/game';
import { GOOD_LABELS, ROLE_LABELS } from '../labels';
import { deploymentNote } from './deployChoice';
import type { Board, BoardShip } from '../session/board';
import { GoodsList } from './parts';

interface ShipsPanelProps {
  readonly board: Board;
  readonly nameOf: (id: PlayerId) => string;
  /** My own cargo (private, §4); empty when no private view is on screen. */
  readonly myCargo: Readonly<Record<ShipId, Goods>>;
  readonly viewerId: PlayerId | null;
}

const SMUGGLING_RESULT = labels('shared.ships.smuggle', ['taken', 'caught', 'seized', 'lost'] as const);

const fmt = (n: number): string => (n > 0 ? `+${n}` : String(n));

function Modifier({ ship }: { readonly ship: BoardShip }) {
  const m = ship.modifier;
  if (!m) return null;
  return (
    <div className="v7-mod" title={t('shared.ship.modTip')}>
      {t('shared.ship.modRoll', { base: m.base })}
      {m.guard !== 0 && t('shared.ship.modGuard', { n: fmt(m.guard) })}
      {m.pirate !== 0 && t('shared.ship.modPirate', { n: fmt(m.pirate) })}
      {m.event !== 0 && t('shared.ship.modEvent', { n: fmt(m.event) })}
      {m.island !== 0 && t('shared.ship.modIsland', { n: fmt(m.island) })} → <b>{m.final}</b>
    </div>
  );
}

function deploymentsOn(board: Board, shipId: ShipId): Deployment[] {
  return ROLE_IDS.flatMap((role) => board.revealedRoles.filter((d) => d.role === role && d.targetShipId === shipId));
}

/** This round's ships (§4: owner public, cargo hidden until resolved) and the roles revealed on them. */
export function ShipsPanel({ board, nameOf, myCargo, viewerId }: ShipsPanelProps) {
  if (!board.launched) {
    return <p className="v7-muted">{t('shared.ships.notYet')}</p>;
  }
  if (board.ships.length === 0) {
    return <p className="v7-muted">{t('shared.ships.nobody')}</p>;
  }
  return (
    <div className="v7-ships">
      {board.ships.map((ship) => {
        const roles = deploymentsOn(board, ship.id);
        const cargo = ship.cargo ?? myCargo[ship.id] ?? null;
        return (
          <article key={ship.id} className={`v7-ship ${ship.outcome ?? ''}`}>
            <header>
              <strong>{t('shared.ship.of', { name: nameOf(ship.owner) })}{ship.owner === viewerId && <em>{t('shared.you')}</em>}</strong>
              {ship.outcome && <span className={`v7-outcome ${ship.outcome}`}>{ship.outcome === 'arrived' ? t('shared.ships.arrived') : t('shared.ships.sunk')}</span>}
            </header>
            <div className="v7-ship-cargo">
              <span className="v7-muted">{ship.cargo ? t('shared.ships.cargo') : cargo ? t('shared.ships.yourCargo') : t('shared.ships.cargo')}</span>{' '}
              {cargo ? <GoodsList goods={cargo} /> : <span className="v7-muted">{t('shared.ships.hidden')}</span>}
              {ship.confiscated.map((c) => (
                <span key={c.good} className="v7-note">{t('shared.ships.seized', { units: c.units, good: GOOD_LABELS[c.good] })}</span>
              ))}
            </div>
            {roles.length > 0 && (
              <div className="v7-ship-roles">
                {roles.map((d) => (
                  <span key={`${d.role}-${d.playerId}`} className={`v7-role r-${d.role}`}>
                    {t('shared.ship.roleBy', { role: ROLE_LABELS[d.role], name: nameOf(d.playerId) })}
                    {deploymentNote(d) && t('shared.ship.roleNote', { note: deploymentNote(d) ?? '' })}
                  </span>
                ))}
              </div>
            )}
            {ship.smuggling && <div className="v7-note">{t('shared.ships.smuggling', { result: SMUGGLING_RESULT[ship.smuggling] })}</div>}
            <Modifier ship={ship} />
          </article>
        );
      })}
    </div>
  );
}

