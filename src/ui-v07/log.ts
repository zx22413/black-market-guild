import { joinList, t } from '../i18n';
import { GOODS, type Goods, type MatchEvent, type PlayerId, type ShipId } from '../v07/game';
import { CASH_REASON_LABELS, GOOD_LABELS, ROLE_LABELS, VOYAGE_EVENT_LABELS, ISLAND_LABELS } from './labels';

/** "2 木材、1 鐵礦" / "2 Wood, 1 Iron"; "—" for nothing. */
export function goodsText(goods: Goods): string {
  const parts = GOODS.filter((g) => goods[g] > 0).map((g) => `${goods[g]} ${GOOD_LABELS[g]}`);
  return parts.length > 0 ? joinList(parts) : '—';
}

export interface LogContext {
  readonly nameOf: (id: PlayerId) => string;
  /** "小明的船"; resolved from the events seen so far. */
  readonly shipOf: (id: ShipId) => string;
}

/** One readable line per public event (the sailing log drawer); null for events not worth a line. */
export function eventLine(event: MatchEvent, ctx: LogContext): string | null {
  const { nameOf, shipOf } = ctx;
  switch (event.type) {
    case 'islands-chosen':
      return t('misc.log.islands', {
        list: joinList(Object.entries(event.islands).map(([id, island]) => t('misc.log.islandPick', { name: nameOf(id), island: ISLAND_LABELS[island] }))),
      });
    case 'round-started':
      return t('misc.log.round', { round: event.round });
    case 'goods-produced':
      return null;
    case 'demand-revealed':
      return t('misc.log.demand', { goods: goodsText(event.demand) });
    case 'wanted-marked':
      return event.players.length > 0 ? t('misc.log.wanted', { names: joinList(event.players.map(nameOf)) }) : null;
    case 'buildings-built':
      return joinList(event.builds.map((b) => t('misc.log.built', { name: nameOf(b.playerId) })));
    case 'ships-arriving':
      return t('misc.log.arriving', { names: joinList(event.ships.map((s) => nameOf(s.owner))) });
    case 'ships-launched':
      return event.ships.length > 0 ? t('misc.log.launched', { names: joinList(event.ships.map((s) => nameOf(s.owner))) }) : t('misc.log.noLaunch');
    case 'cash-changed':
      return event.amount === 0
        ? null
        : t('misc.log.cash', { name: nameOf(event.playerId), amount: `${event.amount > 0 ? '+' : ''}${event.amount}`, reason: CASH_REASON_LABELS[event.reason] });
    case 'voyage-event-revealed':
      return t('misc.log.voyageEvent', { event: VOYAGE_EVENT_LABELS[event.event] });
    case 'roles-revealed':
      return event.deployments.length === 0
        ? null
        : t('misc.log.role', {
            role: ROLE_LABELS[event.role],
            list: joinList(event.deployments.map((d) => (d.targetShipId ? t('misc.log.deployTarget', { name: nameOf(d.playerId), ship: shipOf(d.targetShipId) }) : nameOf(d.playerId)))),
          });
    case 'voyage-modifiers':
      return event.modifiers
        .map((m) =>
          t('misc.log.modifiers', { ship: shipOf(m.shipId), base: m.base, guard: fmt(m.guard), pirate: fmt(m.pirate), event: fmt(m.event), island: fmt(m.island), final: m.final }),
        )
        .join('\n');
    case 'ship-resolved':
      return t(event.outcome === 'arrived' ? 'misc.log.arrived' : 'misc.log.sank', { ship: shipOf(event.shipId), cargo: goodsText(event.cargo) });
    case 'goods-confiscated':
      return t('misc.log.confiscated', { ship: shipOf(event.shipId), units: event.units, good: GOOD_LABELS[event.good] });
    case 'smuggling-settled':
      return t('misc.log.smuggling', { ship: shipOf(event.shipId), result: t(`misc.log.smuggling.${event.result}`) });
    case 'market-settled': {
      const changes = GOODS.filter((g) => event.priceBefore[g] !== event.priceAfter[g]).map((g) =>
        t(event.priceAfter[g] > event.priceBefore[g] ? 'misc.log.priceUp' : 'misc.log.priceDown', { good: GOOD_LABELS[g] }),
      );
      return t('misc.log.market', { changes: joinList(changes) || t('misc.log.priceSame') });
    }
    case 'goods-salvaged':
      return t('misc.log.salvaged', { name: nameOf(event.playerId), good: GOOD_LABELS[event.good] });
    case 'spice-spoiled':
      return t('misc.log.spoiled', { list: joinList(Object.entries(event.spoiled).map(([id, n]) => t('misc.log.spoiledOne', { name: nameOf(id), n }))) });
    case 'leftover-bought':
      return t('misc.log.leftover', { name: nameOf(event.playerId), good: GOOD_LABELS[event.good], value: event.value });
    case 'match-ended':
      return t('misc.log.ended');
    case 'phase-started':
    case 'round-ended':
    // V0.8 simulation prototype only (never in the live rules).
    case 'materials-used':
    case 'trade-protected':
    case 'v08-effect':
    case 'dark-tide-rising':
    case 'final-round':
    case 'phase-two-started':
    case 'boss-event':
    case 'dark-tide-loss':
    case 'tide-candidates':
    case 'tide-revealed':
    case 'late-card':
      return null;
  }
}

const fmt = (n: number): string => (n > 0 ? `+${n}` : String(n));
