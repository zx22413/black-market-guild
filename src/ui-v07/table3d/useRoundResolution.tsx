import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { t } from '../../i18n';
import { ESCORT_EFFECTS, SETTLED_EFFECTS, facilityReactions, workGoods, type FacilityReaction } from './facilityShow';
import { skillMoments } from '../beats/skillShow';
import type { Deployment, GoodId, Goods, MatchEvent, PlayerId, PrivateEvent, ShipId, TideKind, V08Effect, VoyageEventId } from '../../v07/game';
import type { FitPoint } from '../../ui/scene/CameraRig';
import { PLAYER_ISLAND_RADIUS, TARGET_ISLAND_RADIUS, seatPosition } from '../../ui/scene/layout';
import { shipPose } from '../../ui/scene/Ships';
import type { ShipState } from '../../ui/scene/tableModel';
import { BeatTag } from '../beats/BeatTag';
import { countdownLabel, useAutoAdvance } from './useAutoAdvance';
import { ReceiptCard } from '../beats/ReceiptCard';
import { shipLabel } from '../beats/shipLabel';
import { berthsOf } from '../scene/berth';
import { buildReceipt, buildShipBeat, resolvedShips, type ShipBeat } from '../beats/shipBeat';
import { useBeatSounds } from '../audio/useBeatSounds';
import { useBeatPlayback } from '../beats/useBeatPlayback';
import { ROLE_LABELS } from '../labels';
import { beatLayer } from '../scene/BeatScene';
import type { BeatSeat } from '../scene/beatStage';
import { CannonVolley, RepairRun } from '../scene/FacilityWorks';
import { WORK_SECONDS } from '../scene/facilityWorkMath';
import { around } from '../scene/focusMath';
import type { TablePin } from '../scene/TableCanvas';
import { Flights, placePoint, type PlaceContext } from './Flights';
import { MarketCard } from './MarketCard';
import { revealArrows, revealGroups, type RoleArrow } from './revealModel';
import { withGoodIcons } from './GoodIcon';
import { Flow, IconDisc, InfoIcon, tokenIconUrl } from './icons';
import { LockHint } from './LockHint';
import { InspectionBanner, RevealChips, SkipButton, StageSteps, WantedBanner, WantedChips } from './ResolveBar';
import { coveredCrates, inspectedCrates, inspectionNotes } from './inspectionShow';
import { WantedFlag } from '../scene/WantedFlag';
import { RoleArrows } from './RoleArrows';
import { Spotlight } from '../scene/Spotlight';
import { RoleBadges } from './RoleBadges';
import { roleKey, roleResults } from './roleResults';
import { cashSoFar, flightLaunches, marketRows, settlementFlights, type Flight } from './settlementModel';
import { VoyageEventCard, VoyageEventChip } from './VoyageEventCard';
import type { RoundCard } from './roundCard';
import { TideIcon } from './tideIcons';
import './roundCard.css';
import { RoundCardShow } from './RoundCardShow';

// Everything after the roles are deployed, on the same table (docs/ui/v07-event-presentation.md
// §1.5–§1.9, §2): the roles revealed as arrows, then one beat per ship (yours in full, the others
// at a quicker pace), the market row by row at the harbor, the settlement as flights of coins and
// crates grouped by ship, and your bill. Then the next round.

/** A line over an island during the resolution: a building at work or 拾荒's catch; `shields` when it turned a tide away. */
interface Reaction {
  readonly playerId: PlayerId;
  readonly shipId: ShipId | null;
  readonly effect: V08Effect;
  readonly text: string;
  readonly shields?: TideKind;
}

export type ResolutionStage = 'wanted' | 'event' | 'reveal' | 'voyage' | 'market' | 'settle' | 'receipt';

/** Pace of each part, in ms (initial values to tune in play). */
const PACE = { wanted: 3000, revealGroup: 1600, nextShip: 1000, marketRow: 1000, afterMarket: 5000, flight: 1100, afterSettle: 900 } as const;
/** V0.8 prototype: a building's own show holds the settlement this long (ms), a little past the show itself. */
const WORK_PACE = WORK_SECONDS * 1000 + 200;
/** 軍火查緝 (§7.4): each inspected ship holds the settlement this long (ms): the crate leaves, then the line is read. A ship that loses several holds a little longer, until its last crate is off (`flightLaunches`). */
const INSPECTION_PACE = 2800;
/**
 * The market card stands on the sea off the market island's front right, a bearing no seat's lane
 * takes with three or four players, so it covers neither the island's price board nor a berth.
 */
const MARKET_CARD_BEARING = (40 * Math.PI) / 180;
const MARKET_CARD_AT = [Math.cos(MARKET_CARD_BEARING) * (TARGET_ISLAND_RADIUS + 9), 1, Math.sin(MARKET_CARD_BEARING) * (TARGET_ISLAND_RADIUS + 9)] as const;
/**
 * V0.8 prototype: a building's show is small from over the whole table, so the camera comes in on its owner's island
 * for it, with the ship the armory's guns fire on (the tradehouse's show stays on the island).
 */
function workCamera(flight: Flight, ctx: PlaceContext): FitPoint[] {
  const [x, , z] = placePoint({ kind: 'island', playerId: flight.playerId }, ctx);
  const ship = flight.work?.building === 'armory' && flight.shipId !== null ? [{ position: placePoint({ kind: 'ship', shipId: flight.shipId }, ctx) }] : [];
  return [...around([x, 0, z], PLAYER_ISLAND_RADIUS + 2.5), { position: [x, 12, z] }, ...ship];
}

/** V0.8 prototype: a building's show at a ship's outcome (the repair yard, the armory's counter-fire): its owner's island and that ship. */
function voyageWorkCamera(r: Pick<FacilityReaction, 'playerId' | 'shipId'>, ctx: PlaceContext): FitPoint[] {
  const [x, , z] = placePoint({ kind: 'island', playerId: r.playerId }, ctx);
  if (r.shipId === null) return [...around([x, 0, z], PLAYER_ISLAND_RADIUS + 2.5), { position: [x, 12, z] }];
  const at = placePoint({ kind: 'ship', shipId: r.shipId }, ctx);
  // The ship's result card stands aside meanwhile (`asideOf`): it stays in the picture too.
  const [cx, , cz] = asideOf(at, r, ctx);
  return [...around([x, 0, z], PLAYER_ISLAND_RADIUS + 2.5), { position: [x, 12, z] }, ...around(at, 6), { position: [cx, 0, cz], clearance: RESULT_CARD_ROOM }];
}

/** Screen room kept over the spot the ship's result card moves to during a building's show, in px. */
const RESULT_CARD_ROOM = 270;

/** How far to the side of the island-to-ship line the ship's result card stands, as a share of that line's length. */
const CARD_ASIDE = 0.55;

/**
 * `at` (the ship's result card) moved off the line from the building's island to the ship, square to it: to the far
 * side of the table when there is one, else to the right.
 */
function asideOf(at: readonly [number, number, number], r: Pick<FacilityReaction, 'playerId' | 'shipId'>, ctx: PlaceContext): readonly [number, number, number] {
  if (r.shipId === null) return at;
  const [ix, , iz] = placePoint({ kind: 'island', playerId: r.playerId }, ctx);
  const [sx, , sz] = placePoint({ kind: 'ship', shipId: r.shipId }, ctx);
  const [dx, dz] = [ix - sx, iz - sz];
  // The two normals of the line; the one that leads up the screen (−z), and on a tie the one that leads right (+x).
  const [nx, nz] = dx < -1e-6 || (Math.abs(dx) <= 1e-6 && dz < 0) ? [-dz, dx] : [dz, -dx];
  return [at[0] + nx * CARD_ASIDE, at[1], at[2] + nz * CARD_ASIDE];
}

/** Where a building's show is said: at the near rim of its owner's island. */
function workChipAt(flight: Flight, ctx: PlaceContext): readonly [number, number, number] {
  const [x, , z] = placePoint({ kind: 'island', playerId: flight.playerId }, ctx);
  return [x, 0, z + PLAYER_ISLAND_RADIUS * 0.8];
}

/** The card is about this wide on the table (it hangs centered on its point), so the camera keeps both its sides in view. */
const MARKET_CARD_HALF = 10;
/** Ships that do not involve you play this much faster (presentation default, see the doc §4). */
const OTHERS_SPEED = 1.5;

/** 軍火查緝 (§7.4): the bank at a ship, taking its arms or turned away by its cover. */
const isInspection = (flight: Flight | null | undefined): boolean => flight?.kind === 'inspection' || flight?.kind === 'inspection-cover';

export interface ResolutionInput {
  readonly events: readonly MatchEvent[];
  readonly privateEvents: readonly PrivateEvent[];
  /** The round being resolved, or null when there is none to show. */
  readonly round: number | null;
  /** Hold everything (the reroll card is still open). */
  readonly paused: boolean;
  /** Stay on the market card once its rows are in (the tutorial explains the prices there). */
  readonly holdMarket?: boolean;
  /** Keep the voyage event card up (not shrinking to the corner) until released (the tutorial explains it). */
  readonly holdEvent?: boolean;
  /** The skip buttons cannot be pressed (the tutorial teaches what they would skip). */
  readonly lockSkips?: boolean;
  /** Hide the voyage event card for now (the card stays held, only out of sight). */
  readonly hideEvent?: boolean;
  /** Stay on the ship being shown in the voyage (the tutorial explains its result). */
  readonly holdVoyage?: boolean;
  readonly seats: readonly BeatSeat[];
  readonly angles: readonly number[];
  readonly laneOf: (id: PlayerId) => number;
  /**
   * The seat whose private view is on screen; null on a hot-seat table between turns, when no
   * one's secrets may show (no intel notes, no "你", no personal bill).
   */
  readonly viewer: PlayerId | null;
  readonly nameOf: (id: PlayerId) => string;
  readonly weather: VoyageEventId | null;
  /** V0.8 prototype: the cards this round turned up (roundCard.ts), shown in place of the plain voyage event card. */
  readonly cards?: readonly RoundCard[];
  readonly onFinish: () => void;
  /** Online rooms: seconds the two presses (「開始航程」, the bill) wait before going on by themselves. */
  readonly autoAdvanceSeconds?: number;
  /** An online spectator: no button asks for a press (the show goes on by itself after `autoAdvanceSeconds`). */
  readonly autoFlow?: boolean;
}

export interface Resolution {
  readonly stage: ResolutionStage | null;
  /** The round `stage` is for (it lags one render behind a change of round). */
  readonly stageRound: number | null;
  /** How many events the table should be built from at this point. */
  readonly cutoff: number;
  /** Cash moved by the settlement flights shown so far, on top of the table's cash. */
  readonly cashBonus: Readonly<Record<PlayerId, number>>;
  readonly shipState: (id: ShipId) => ShipState;
  readonly camera: readonly FitPoint[] | null;
  readonly ringed: ReadonlySet<PlayerId> | undefined;
  /** Whose ship's result is showing in the voyage right now. */
  readonly outcomeOf: PlayerId | null;
  /** The market card is up and every row of it has played. */
  readonly marketDone: boolean;
  readonly wrapShip: ((id: ShipId, ship: ReactNode) => ReactNode) | undefined;
  readonly pins: readonly TablePin[];
  /** V0.8 prototype: the seats whose building is at work right now (a new key makes it hop). */
  readonly facilityPulses: ReadonlyMap<PlayerId, string>;
  /** V0.8 prototype: the ship whose skill is going off right now (a new key makes what the skill built on it flash and hop). */
  readonly skillPulses: ReadonlyMap<ShipId, string>;
  readonly scene: ReactNode;
  readonly bar: ReactNode;
  readonly overlay: ReactNode;
  readonly onTableClick: (() => void) | undefined;
  /**
   * During the market beat, the prices for the market strip: the old price until that good's
   * row has been revealed, then the new one (which flashes). Undefined otherwise.
   */
  readonly marketPrices: Goods | undefined;
  readonly changedGoods: ReadonlySet<GoodId> | undefined;
}

/** Counts up by one every `ms` while `running`, from 0 to `max`; restarts when `reset` changes. */
/** Counts up to `max`, waiting `ms` before each step (or `ms(shown)`, given how many are shown). */
function useTicker(max: number, ms: number | ((shown: number) => number), running: boolean, reset: unknown): readonly [number, (n: number) => void] {
  const [n, setN] = useState(0);
  useEffect(() => setN(0), [reset]);
  const wait = typeof ms === 'number' ? ms : ms(n);
  useEffect(() => {
    if (!running || n >= max) return;
    const timer = setTimeout(() => setN((v) => v + 1), wait);
    return () => clearTimeout(timer);
  }, [running, n, max, wait]);
  return [Math.min(n, max), setN] as const;
}

const lastIndex = (events: readonly MatchEvent[], test: (e: MatchEvent) => boolean): number => {
  let last = -1;
  events.forEach((e, i) => {
    if (test(e)) last = i;
  });
  return last;
};

/**
 * A ship that sails over more than one round (a freighter): 'out' = launched this round and still at sea when
 * it ends, 'in' = launched earlier and resolved in this round; null for a ship that is launched and resolved here.
 */
export type ShipCarry = 'out' | 'in' | null;

/** How far apart (px) a guild's rows of role badges stand, so two ships' badges never pile up (a row of two badges is about this wide). */
const BADGE_ROW_PX = 100;
/** The near island's badges also go this far up the screen, off the island's own name badge. */
const BADGE_LEAD_PX = 85;

/**
 * Where a ship is at each stage of the round's show. It only ever moves on: at the dock while the
 * wanted flag is up (the voyage event is not out yet), at sea from the event card through the role
 * reveal, then each ship to its outcome as its beat plays (`beatIndex` is its place in the voyage,
 * `focus` the state of the beat on screen); from the market on, every ship rests at its outcome.
 */
export function stageShipState(stage: ResolutionStage, beatIndex: number, voyageIndex: number, resting: ShipState, focus: ShipState | null, carry: ShipCarry = null): ShipState {
  if (carry === 'out') return stage === 'wanted' ? 'docked' : 'atSea';
  if (carry === 'in') {
    // Already out at sea from an earlier round: it stays there until its own beat sails it in to be resolved.
    if (stage === 'voyage') {
      if (beatIndex >= 0 && beatIndex < voyageIndex) return resting;
      if (beatIndex === voyageIndex && focus) return focus;
      return 'atSea';
    }
    return stage === 'wanted' || stage === 'event' || stage === 'reveal' ? 'atSea' : resting;
  }
  if (stage === 'wanted') return 'docked';
  if (stage === 'event' || stage === 'reveal') return 'sailing';
  if (stage === 'voyage') {
    if (beatIndex >= 0 && beatIndex < voyageIndex) return resting;
    if (beatIndex === voyageIndex && focus) return focus;
    return 'sailing';
  }
  return resting;
}

const NO_PULSES: ReadonlyMap<PlayerId, string> = new Map();
const NO_SKILL_PULSES: ReadonlyMap<ShipId, string> = new Map();
/** How high over an island a building's line hangs (the island moments' height). */
const FACILITY_CHIP_HEIGHT = 7;

export function useRoundResolution(input: ResolutionInput): Resolution {
  const { events, privateEvents, round, paused, seats, angles, laneOf, viewer, nameOf, weather, cards, onFinish, holdMarket = false, holdEvent = false, lockSkips = false, hideEvent = false, holdVoyage = false, autoAdvanceSeconds, autoFlow = false } = input;
  // Who is wanted this round (§9.6, marked at the round's start): a red flag goes up on their
  // islands for a moment, then the voyage event's card (§5 step 5), then the roles are revealed.
  const wantedIds = useMemo(() => events.flatMap((e) => (e.type === 'wanted-marked' && e.round === round ? e.players : [])), [events, round]);
  const bossCard = cards?.find((c) => c.kind === 'voyage' && c.boss) ?? null;
  const afterWanted: ResolutionStage = weather || (cards?.length ?? 0) > 0 ? 'event' : 'reveal';
  const firstStage: ResolutionStage = wantedIds.length > 0 ? 'wanted' : afterWanted;
  const [stage, setStage] = useState<ResolutionStage>(firstStage);
  // The caller passes a new function every render; timers call the latest one.
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const finish = () => finishRef.current();
  // The round `stage` belongs to: the stage kept from the last round is stale for a render after the round changes.
  const [stageRound, setStageRound] = useState<number | null>(round);
  useEffect(() => {
    setStage(firstStage);
    setStageRound(round);
  }, [round]); // eslint-disable-line react-hooks/exhaustive-deps
  // The flag stays up for a few seconds (unless skipped), then the event card follows.
  useEffect(() => {
    if (stage !== 'wanted' || paused) return;
    const timer = setTimeout(() => setStage(afterWanted), PACE.wanted);
    return () => clearTimeout(timer);
  }, [stage, paused, afterWanted]);
  const active = round !== null;
  const roundEvents = useMemo(() => (round === null ? [] : events.filter((e) => !('round' in e) || e.round === round)), [events, round]);

  // Who owns which ship this round, from the launch.
  const owners = useMemo(() => {
    const launch = roundEvents.find((e): e is Extract<MatchEvent, { type: 'ships-launched' }> => e.type === 'ships-launched');
    const arriving = roundEvents.find((e): e is Extract<MatchEvent, { type: 'ships-arriving' }> => e.type === 'ships-arriving');
    return new Map([...(arriving?.ships ?? []), ...(launch?.ships ?? [])].map((s) => [s.id, s.owner]));
  }, [roundEvents]);
  // Ships that cross rounds: those coming in from an earlier round, and those launched now that this round does not resolve.
  const arrivingIds = useMemo(() => new Set(roundEvents.flatMap((e) => (e.type === 'ships-arriving' ? e.ships.map((s) => s.id) : []))), [roundEvents]);
  const outcomes = useMemo(() => new Map(roundEvents.flatMap((e) => (e.type === 'ship-resolved' ? [[e.shipId, e.outcome] as const] : []))), [roundEvents]);

  // Reveal: role groups one by one.
  const groups = useMemo(() => (round === null ? [] : revealGroups(events, round)), [events, round]);
  const [groupsShown, setGroupsShown] = useTicker(
    groups.length,
    () => PACE.revealGroup,
    active && stage === 'reveal' && !paused,
    round,
  );
  const arrows = useMemo(
    () => groups.slice(0, groupsShown).flatMap((g, gi) => revealArrows(g, angles, laneOf, (id) => owners.get(id)).map((a) => ({ ...a, group: gi }))),
    [groups, groupsShown, angles, laneOf, owners],
  );

  // Voyage: one beat per ship in resolution order; yours (or ones you sent a role to) in full.
  const beats = useMemo(() => (round === null ? [] : resolvedShips(events, round).flatMap((id) => buildShipBeat(events, id) ?? [])), [events, round]);
  // With no one viewing (hot-seat) every ship plays at full pace: each concerns someone at the table.
  const mine = (b: ShipBeat) =>
    viewer === null || b.owner === viewer || groups.some((g) => g.deployments.some((d) => d.playerId === viewer && d.targetShipId === b.shipId));
  const [voyageIndex, setVoyageIndex] = useState(0);
  useEffect(() => setVoyageIndex(0), [round]);
  const beat = stage === 'voyage' ? (beats[voyageIndex] ?? null) : null;
  const playback = useBeatPlayback(beat, beat && !mine(beat) ? OTHERS_SPEED : 1, !paused, false);
  useBeatSounds(beat, playback.view);
  const nextShip = () => {
    if (voyageIndex + 1 < beats.length) setVoyageIndex(voyageIndex + 1);
    else setStage('market');
  };
  useEffect(() => {
    if (stage !== 'voyage' || !playback.view.done || holdVoyage) return;
    const timer = setTimeout(nextShip, PACE.nextShip);
    return () => clearTimeout(timer);
  }); // re-armed on every render while the beat is done

  // Market rows, then the settlement flights.
  const cardDemand = useMemo(() => {
    const d = roundEvents.find((e): e is Extract<MatchEvent, { type: 'demand-revealed' }> => e.type === 'demand-revealed');
    return d?.demand ?? { wood: 0, iron: 0, spice: 0, arms: 0 };
  }, [roundEvents]);
  const rows = useMemo(() => (round === null ? [] : marketRows(events, round, cardDemand)), [events, round, cardDemand]);
  const [rowsShown, setRowsShown] = useTicker(rows.length, PACE.marketRow, stage === 'market', `${round}-market`);
  const flights = useMemo(() => (round === null ? [] : settlementFlights(events, round)), [events, round]);
  const [flightsShown, setFlightsShown] = useTicker(flights.length, (shown) => (flights[shown - 1]?.work ? WORK_PACE : isInspection(flights[shown - 1]) ? INSPECTION_PACE + (flightLaunches(flights[shown - 1]!).at(-1) ?? 0) * 1000 : PACE.flight), stage === 'settle', `${round}-settle`);
  useEffect(() => {
    if (stage === 'market' && rowsShown >= rows.length) {
      if (holdMarket) return undefined;
      const timer = setTimeout(() => setStage('settle'), PACE.afterMarket);
      return () => clearTimeout(timer);
    }
    if (stage === 'settle' && flightsShown >= flights.length) {
      // The bill is personal: with no one viewing (hot-seat between turns) the round just ends.
      const timer = setTimeout(() => (viewer === null ? finish() : setStage('receipt')), PACE.afterSettle);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [stage, rowsShown, rows.length, flightsShown, flights.length, viewer, holdMarket]); // finish reads a ref

  // How far the table is built at each stage.
  const cutoff = useMemo(() => {
    if (round === null) return events.length;
    const revealEnd = lastIndex(events, (e) => e.type === 'roles-revealed' && e.round === round) + 1;
    // The voyage event is public from the round's start (§5), so the table already knows it at every stage.
    if (stage === 'wanted' || stage === 'event' || stage === 'reveal' || stage === 'voyage') return revealEnd;
    if (stage === 'market' || stage === 'settle') return lastIndex(events, (e) => e.type === 'market-settled' && e.round === round) + 1;
    return lastIndex(events, (e) => e.type === 'round-ended' && e.round === round) + 1;
  }, [events, round, stage]);

  const carryOf = (id: ShipId): ShipCarry => (arrivingIds.has(id) ? 'in' : owners.has(id) && !outcomes.has(id) ? 'out' : null);
  const restingState = (id: ShipId): ShipState =>
    outcomes.get(id) === 'sank' ? 'sunk' : outcomes.get(id) === 'arrived' ? 'arrived' : carryOf(id) === 'out' ? 'atSea' : 'sailing';
  const tag = beat ? <BeatTag beat={beat} view={playback.view} names={Object.fromEntries(seats.map((s) => [s.id, s.name]))} viewer={viewer} /> : null;
  const layer = beat ? beatLayer({ beat, view: playback.view, angles, laneOf, weather, tag, seats, settled: beats.slice(0, voyageIndex), hold: holdVoyage }) : null;
  const shipState = (id: ShipId): ShipState =>
    stageShipState(stage, beats.findIndex((b) => b.shipId === id), voyageIndex, restingState(id), layer?.focusState ?? null, carryOf(id));

  // The two stops that wait for a press go on by themselves online, so no one holds the table.
  // (A hook, so it stays above the early return below.)
  const waitingAt = autoAdvanceSeconds === undefined || paused ? null : stage === 'reveal' && groupsShown >= groups.length ? 'reveal' : stage === 'receipt' && viewer !== null ? 'receipt' : null;
  const secondsLeft = useAutoAdvance(waitingAt === null ? null : `${round}-${waitingAt}`, autoAdvanceSeconds ?? 0, () => {
    if (waitingAt === 'reveal') setStage(beats.length > 0 ? 'voyage' : 'market');
    else if (waitingAt === 'receipt') finish();
  });

  if (!active) {
    return { stage: null, stageRound: null, cutoff: events.length, cashBonus: {}, shipState: () => 'docked', camera: null, ringed: undefined, facilityPulses: NO_PULSES, skillPulses: NO_SKILL_PULSES, marketDone: false, outcomeOf: null, wrapShip: undefined, pins: [], scene: null, bar: null, overlay: null, onTableClick: undefined, marketPrices: undefined, changedGoods: undefined };
  }

  const colorOf = (id: string) => seats.find((s) => s.id === id)?.color ?? '#888';
  const olderArrows = new Set(arrows.filter((a) => stage !== 'reveal' || a.group < groupsShown - 1).map((a) => a.key));
  const showArrows = stage === 'reveal' || stage === 'voyage';
  // During the voyage only the arrows at the ship being played stay: the rest would cross the close-up.
  // Once the outcome is out the ship sails on to port or goes down, and they would point at empty water.
  const shownArrows: readonly RoleArrow[] = stage === 'voyage' ? arrows.filter((a) => beat !== null && !playback.view.showOutcome && a.targetShipId === beat.shipId) : arrows;
  // Settlement: the flight in the air and its label at the destination.
  const placeCtx: PlaceContext = { angles, laneOf, ships: new Map([...owners].map(([id, owner]) => [id, { owner, state: restingState(id) }])) };
  const flying = stage === 'settle' && flightsShown > 0 ? flights[flightsShown - 1]! : null;
  // 軍火查緝: the bank taking arms off a ship, the settlement's first flights.
  const inspecting = isInspection(flying);
  const coverHeld = flying?.kind === 'inspection-cover';
  const flightPins: TablePin[] = flying
    ? [
        {
          id: `flight-${flying.key}`,
          // A building's show is said under its island, clear of the roof and the ship the show plays over.
          // 軍火查緝 is said at the ship the crates leave, not at the harbor they go to.
          position: flying.work ? workChipAt(flying, placeCtx) : placePoint(inspecting ? flying.from : flying.to, placeCtx),
          // A far-side island sits near the phone's edge and the chip is wider than its room: keep it on screen.
          clamp: true,
          node: (
            <span key={flying.key} className={`flight-chip ${flying.amount !== null && flying.amount < 0 ? 'down' : ''} ${flying.work ? 'work' : ''} ${inspecting ? 'inspect' : ''} ${coverHeld ? 'cover' : ''}`} style={{ borderColor: colorOf(flying.playerId) }}>
              {flying.amount !== null && <b>{flying.amount >= 0 ? '+' : '−'}{Math.abs(flying.amount)} G</b>} {flying.playerId === viewer ? t('resolve.you') : nameOf(flying.playerId)} · {withGoodIcons(flying.label)}{flying.shipId && <small> · {shipLabel(events, round!, flying.shipId, viewer, nameOf)}</small>}
            </span>
          ),
        },
      ]
    : [];
  // Role badges hang on what each role targeted, ringed in the sender's color, from its reveal
  // until the bill (the lighthouse's extra look stays low-key: no badge).
  // Roles stay secret until the reveal: no badges while the flag and the event card are up.
  const badgeGroups = stage === 'reveal' ? groups.slice(0, groupsShown) : stage === 'receipt' || stage === 'wanted' || stage === 'event' ? [] : groups;
  const badgeShips = [...owners].map(([id, owner]) => ({ id, owner, state: shipState(id) }));
  const berths = berthsOf(badgeShips);
  const badgeCtx: PlaceContext = { angles, laneOf, ships: new Map(badgeShips.map((s) => [s.id, { owner: s.owner, state: s.state }])), berths };
  // One guild's ships ride side by side, so their badge rows hang at different depths too: a row's worth of badges is wider than the berth gap.
  // A guild's badge rows stand side by side (a row is about as wide as the berth gap is on screen, so the berth alone is not enough),
  // and the near island's go up the screen, clear of its own name badge.
  const badgeSlide = (shipId: ShipId): number => {
    const owner = owners.get(shipId);
    const count = badgeShips.filter((s) => s.owner === owner).length;
    return (badgeRow(shipId) - (count - 1) / 2) * BADGE_ROW_PX;
  };
  // V0.8 prototype: a building at work says so over its island and hops: with its ship's outcome, or once the market has settled.
  // V0.8 prototype: the ship's own skill going off: what it built on the ship flashes with each die skill, and again with a raise's outcome.
  const skillPulses = new Map<ShipId, string>();
  if (stage === 'voyage' && beat) {
    const outcomeSkill = playback.view.showOutcome ? beat.skills.find((m) => m.at === 'outcome') : undefined;
    if (outcomeSkill) skillPulses.set(beat.shipId, `${beat.shipId}-${outcomeSkill.effect}`);
    else if (playback.view.skillsShown > 0) skillPulses.set(beat.shipId, `${beat.shipId}-die-${playback.view.skillsShown}`);
  }
  // 拾荒 pays at the market: said over the freighter owner's island once the market has settled, like a building's line.
  const salvaged = round === null ? [] : skillMoments(events, round).filter((m) => m.at === 'market');
  // The armory's and the tradehouse's effects are about money: they play as shows of their own in the settlement (`flights`).
  const voyageWorks = round === null ? [] : facilityReactions(events, round).filter((r) => !SETTLED_EFFECTS.has(r.effect));
  const atOutcome = voyageWorks.filter((r) => !ESCORT_EFFECTS.has(r.effect));
  // The armory covering the ship it armed: the volley goes off at the guard step its +1 is in, and is said there.
  const coverStep = stage === 'voyage' && beat ? beat.steps.findIndex((s) => s.armory) : -1;
  const covering = coverStep >= 0 && beat && playback.view.stepsShown > coverStep ? voyageWorks.filter((r) => r.shipId === beat.shipId && ESCORT_EFFECTS.has(r.effect)) : [];
  const escorts = playback.view.stepsShown === coverStep + 1 && !playback.view.showOutcome ? covering : [];
  const reactions: Reaction[] = [...atOutcome, ...salvaged.map((m): Reaction => ({ playerId: m.playerId, shipId: null, effect: m.effect, text: t('resolve.reaction.line', { building: m.name, text: m.text }) }))];
  const working =
    stage === 'voyage' && beat && playback.view.showOutcome
      ? reactions.filter((r) => r.shipId === beat.shipId)
      : escorts.length > 0
        ? escorts
        : stage === 'market' && rowsShown >= rows.length
          ? reactions.filter((r) => r.shipId === null)
          : [];
  // The repair yard at work on the ship whose outcome is showing: planks from the yard, the kept crates up on deck.
  const repairs = stage === 'voyage' && beat && playback.view.showOutcome ? atOutcome.filter((r) => r.shipId === beat.shipId && r.building === 'repairyard') : [];
  // The armory firing back on the pirates at that ship: the volley, and their fine coming home to the tower.
  const counters = stage === 'voyage' && beat && playback.view.showOutcome ? atOutcome.filter((r) => r.shipId === beat.shipId && r.effect === 'armory-counter') : [];
  const facilityPulses = new Map([
    ...working.map((r) => [r.playerId, `${round}-${r.shipId ?? 'market'}-${r.effect}`] as const),
    ...(flying?.work ? [[flying.playerId, flying.key] as const] : []),
  ]);
  const reactionPins: TablePin[] = [...new Set(working.map((r) => r.playerId))].map((id) => {
    const [x, , z] = seatPosition(angles[laneOf(id)]!);
    const mine = working.filter((r) => r.playerId === id);
    return {
      id: `facility-${round}-${id}-${mine.map((r) => `${r.shipId ?? 'market'}-${r.effect}`).join('-')}`,
      position: [x, FACILITY_CHIP_HEIGHT, z],
      clamp: true,
      node: (
        <span className="isle-moment gain">
          {mine.map((r, i) => (
            // A tide turned away is the building's big moment: the tide's own glyph, struck out, on dark water.
            <span key={r.effect} className={`isle-chip gain ${r.shields ? 'tide-shield' : ''}`} style={{ animationDelay: `${i * 160}ms` }}>
              {r.shields && (
                <span className="tide-shield-mark">
                  <TideIcon kind={r.shields} wave={false} />
                </span>
              )}
              {r.text}
            </span>
          ))}
        </span>
      ),
    };
  });
  const badgeLift = (shipId: ShipId): number => (seatPosition(angles[laneOf(owners.get(shipId) ?? '')]!)[2] > 0 ? -BADGE_LEAD_PX : 0);
  const badgeRow = (shipId: ShipId): number => {
    const owner = owners.get(shipId);
    const mine = badgeShips.filter((s) => s.owner === owner).map((s) => berths.get(s.id) ?? 0).sort((a, b) => a - b);
    return Math.max(0, mine.indexOf(berths.get(shipId) ?? 0));
  };
  const onShips = new Map<ShipId, Deployment[]>();
  for (const g of badgeGroups) {
    for (const d of g.deployments) {
      if (d.targetShipId) onShips.set(d.targetShipId, [...(onShips.get(d.targetShipId) ?? []), d]);
    }
  }
  const nameOrYou = (id: PlayerId) => (id === viewer ? t('resolve.you') : nameOf(id));
  // A badge is stamped once what it came to is on screen: its ship's outcome, or the market for brokers.
  const results = round === null ? new Map() : roleResults(events, round);
  const shipDone = (shipId: ShipId): boolean => {
    if (stage === 'market' || stage === 'settle') return true;
    const at = beats.findIndex((b) => b.shipId === shipId);
    return stage === 'voyage' && at >= 0 && (at < voyageIndex || (at === voyageIndex && playback.view.showOutcome));
  };
  const marketDone = stage === 'settle' || (stage === 'market' && rowsShown >= rows.length);
  const stamp = (d: Deployment) => {
    const result = results.get(roleKey(d));
    return result && (result.shipId === null ? marketDone : shipDone(result.shipId)) ? result : null;
  };
  const badgePins: TablePin[] = [
    ...[...onShips].map(([shipId, ds]): TablePin => {
      const [x, , z] = placePoint({ kind: 'ship', shipId }, badgeCtx);
      return { id: `badges-${shipId}`, position: [x, 0, z + 4.5], lift: badgeLift(shipId), slide: badgeSlide(shipId), node: <RoleBadges deployments={ds} colorOf={colorOf} nameOf={nameOrYou} stamp={stamp} /> };
    }),
    // Brokers bet on the market: their badges hang at the harbor, on its front-left diagonal where
    // no lane runs (so they never look like they sit on a ship).
  ];

  const marketPins: TablePin[] =
    stage === 'market' ? [{ id: 'market-card', position: MARKET_CARD_AT, clamp: true, node: <MarketCard rows={rows} shown={rowsShown} /> }] : [];

  const camera: readonly FitPoint[] | null =
    stage === 'voyage'
      ? // The repair yard's planks and the armory's counter-fire cross from the island to the ship: both in the picture.
        ((repairs[0] ?? counters[0] ?? escorts[0]) ? voyageWorkCamera((repairs[0] ?? counters[0] ?? escorts[0])!, badgeCtx) : (layer?.camera ?? null))
      : stage === 'market'
        ? [...around([0, 0, 0], 20), ...[-MARKET_CARD_HALF, MARKET_CARD_HALF].map((dx) => ({ position: [MARKET_CARD_AT[0] + dx, MARKET_CARD_AT[1], MARKET_CARD_AT[2]] as const, clearance: 220 }))]
        : stage === 'settle' && flying?.work
          ? workCamera(flying, placeCtx)
          : stage === 'settle' && flying && inspecting
            ? // The inspected ship up close, with the harbor its crates go to.
              [...around(placePoint(flying.from, placeCtx), 6), ...around([0, 0, 0], 8)]
            : null;

  // The ship's result card hangs over the ship, in the way of what a building sends across to it: it stands aside meanwhile.
  const crossing = stage === 'voyage' ? (repairs[0] ?? counters[0] ?? escorts[0]) : undefined;
  const beatPins: readonly TablePin[] = crossing ? (layer?.pins ?? []).map((pin) => (pin.id === `tag-${crossing.shipId}` ? { ...pin, position: asideOf(pin.position, crossing, badgeCtx), clamp: true } : pin)) : (layer?.pins ?? []);

  const current = groups[Math.max(0, groupsShown - 1)];
  const allRevealed = groupsShown >= groups.length;
  // Only a press the show waits for is what the tutorial lights: the event card moves on by itself.
  const go = (label: string, action: () => void, waits = true) =>
    autoFlow ? null : (
      <button type="button" className="primary glow" {...(waits ? { 'data-focus': 'advance' } : {})} onClick={action}>
        {label}
      </button>
    );
  const owner = beat ? (beat.owner === viewer ? t('resolve.you') : nameOf(beat.owner)) : '';
  const wantedSeats = wantedIds.map((id) => ({ name: id === viewer ? t('resolve.you') : nameOf(id), color: colorOf(id) }));
  const bar = (
    <>
      <StageSteps stage={stage ?? 'event'} />
      {stage === 'wanted' ? (
        <>
          <WantedChips seats={wantedSeats} />
          <SkipButton label={t('resolve.skip')} disabled={lockSkips} onClick={() => setStage(afterWanted)} />
        </>
      ) : stage === 'event' ? (
        go(t('resolve.continue'), () => setStage('reveal'), false)
      ) : stage === 'reveal' ? (
        <>
          {groups.length === 0 ? <span className="chip muted">{t('resolve.noRoles')}</span> : <RevealChips groups={groups} shown={groupsShown} />}
          {allRevealed ? go(countdownLabel(beats.length > 0 ? t('resolve.startVoyage') : t('resolve.continue'), waitingAt === 'reveal' ? secondsLeft : null), () => setStage(beats.length > 0 ? 'voyage' : 'market')) : <SkipButton label={t('resolve.revealAll')} disabled={lockSkips} onClick={() => setGroupsShown(groups.length)} />}
        </>
      ) : stage === 'voyage' ? (
        <>
          <span className={`bar-chips ${beat && !mine(beat) ? 'dim' : ''}`} title={beat && !mine(beat) ? t('resolve.notYours') : undefined}>
            <span className="chip">
              <i className="seat-dot" style={{ background: beat ? colorOf(beat.owner) : '#888' }} />
              {owner}
            </span>
            <span className="chip">
              {voyageIndex + 1}/{beats.length}
            </span>
          </span>
          <SkipButton label={t('resolve.skipVoyage')} disabled={lockSkips} onClick={() => setStage('market')} />
        </>
      ) : stage === 'market' ? (
        <>
          <LockHint icon={<InfoIcon />} text={t('resolve.marketHint')} />
          {rowsShown >= rows.length ? go(t('resolve.continue'), () => setStage('settle'), false) : <SkipButton label={t('resolve.skip')} disabled={lockSkips} onClick={() => setStage('settle')} />}
        </>
      ) : stage === 'settle' ? (
        <>
          <span className="bar-chips">
            <span className="chip">
              <IconDisc src={tokenIconUrl('coin')} />
              {flightsShown}/{flights.length}
            </span>
            {flying && <span className="chip">{withGoodIcons(flying.label)}</span>}
          </span>
          <SkipButton label={viewer === null ? t('resolve.skipSettle') : t('resolve.toBill')} disabled={lockSkips} onClick={() => (viewer === null ? finish() : setStage('receipt'))} />
        </>
      ) : null}
    </>
  );

  const receipt = round !== null && viewer !== null ? buildReceipt(events, round, viewer) : { lines: [], net: 0 };
  const revealedRows = rows.slice(0, rowsShown);
  const marketPrices =
    stage === 'market' && rows.length > 0
      ? (Object.fromEntries(rows.map((r) => [r.good, revealedRows.includes(r) ? r.after : r.before])) as Goods)
      : undefined;
  const changedGoods = stage === 'market' ? new Set(revealedRows.filter((r) => r.after !== r.before).map((r) => r.good)) : undefined;
  return {
    stage,
    stageRound,
    cutoff,
    cashBonus: stage === 'settle' ? cashSoFar(flights, flightsShown) : {},
    shipState,
    camera,
    ringed: layer?.ringed,
    wrapShip: layer?.wrapShip,
    pins: [...badgePins, ...beatPins, ...marketPins, ...flightPins, ...reactionPins],
    facilityPulses,
    skillPulses,
    scene: (
      <>
        {stage === 'wanted' && wantedIds.map((id) => <WantedFlag key={`${round}-${id}`} angle={angles[laneOf(id)]!} />)}
        {showArrows && <RoleArrows arrows={shownArrows} colorOf={colorOf} dimmed={(a) => olderArrows.has(a.key)} />}
        {layer?.scene}
        {flying && <Flights key={flying.key} flights={[flying]} ctx={placeCtx} />}
        {repairs.map((r) => {
          const [x, , z] = placePoint({ kind: 'ship', shipId: r.shipId! }, badgeCtx);
          return <RepairRun key={`${round}-${r.shipId}-${r.effect}`} angle={angles[laneOf(r.playerId)]!} ship={[x, 0, z]} goods={workGoods(events, round!, r)} shield={r.shields !== undefined} />;
        })}
        {counters.map((r) => {
          const [x, , z] = placePoint({ kind: 'ship', shipId: r.shipId! }, badgeCtx);
          return <CannonVolley key={`${round}-${r.shipId}-${r.effect}`} angle={angles[laneOf(r.playerId)]!} ship={[x, 0, z]} />;
        })}
        {covering.map((r) => {
          const [x, , z] = placePoint({ kind: 'ship', shipId: r.shipId! }, badgeCtx);
          return <CannonVolley key={`${round}-${r.shipId}-${r.effect}`} angle={angles[laneOf(r.playerId)]!} ship={[x, 0, z]} coins={false} />;
        })}
      </>
    ),
    bar,
    overlay: (
      <>
        {stage === 'wanted' && <WantedBanner seats={wantedSeats} />}
        {inspecting && <InspectionBanner key={`inspection-${round}`} crates={inspectedCrates(events, round!)} covered={coveredCrates(events, round!)} />}
        {weather && stage !== 'wanted' && stage !== 'event' && stage !== 'receipt' && <VoyageEventChip event={weather} {...(bossCard ? { boss: { title: bossCard.title, text: bossCard.lines.join('') } } : {})} />}
        {stage === 'event' && cards && cards.length > 0 ? (
          <RoundCardShow key={round} cards={cards} auto={autoFlow} onDone={() => setStage('reveal')} />
        ) : (
          weather && stage === 'event' && <VoyageEventCard key={round} event={weather} held={holdEvent} hidden={hideEvent} onDone={() => setStage('reveal')} />
        )}
        {stage === 'receipt' && viewer !== null ? <ReceiptCard round={round!} viewer={viewer} lines={receipt.lines} shipName={(id) => shipLabel(events, round!, id, viewer, nameOf)} net={receipt.net} notes={inspectionNotes(events, round!, viewer, (id) => shipLabel(events, round!, id, viewer, nameOf))} onClose={finish} autoCloseIn={waitingAt === 'receipt' ? secondsLeft : null} /> : null}
      </>
    ),
    onTableClick: stage === 'voyage' && !holdVoyage ? () => (playback.next() ? undefined : nextShip()) : undefined,
    marketPrices,
    changedGoods,
    outcomeOf: beat !== null && playback.view.showOutcome ? beat.owner : null,
    marketDone: stage === 'market' && rowsShown >= rows.length,
  };
}
