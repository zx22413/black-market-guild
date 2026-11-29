import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { joinClauses, joinList, t } from '../../i18n';
import { matchMode } from '../analytics/matchStats';
import { GOODS, RULES_CURRENT, eventsOn, type Action, type Goods, type PlayerId, type ShipId } from '../../v07/game';
import type { SafeArea } from '../../ui/scene/CameraRig';
import { soundEngine } from '../audio/soundEngine';
import { bedNow, eventBedFor, matchMusic } from '../audio/soundPlan';
import { SHOW_SOUNDS } from '../audio/roundCardSounds';
import { SoundToggle } from '../audio/SoundToggle';
import { useCountSound } from '../audio/useUiSounds';
import { eventLine } from '../log';
import { beatSeats } from '../scene/beatStage';
import { berthsOf } from '../scene/berth';
import { ShipCargo } from '../scene/InvestIsland';
import { TableCanvas, islandPoint, overviewPoints, platePosition, useTableLayout, type ModelTarget, type TablePin, type TableShip } from '../scene/TableCanvas';
import { marketShow } from '../scene/marketShow';
import { buildBoard } from '../session/board';
import type { GameSession, HumanRequest } from '../session/gameSession';
import { useSession } from '../session/useSession';
import { BookIcon, ExitIcon, LogIcon } from './icons';
import { islandBadgePins, marketBadgePin } from './IslandBadge';
import { islandMarkPins } from './islandMarks';
import { IslandDraft, IslandReveal } from './IslandDraft';
import { MarketStrip } from './MarketStrip';
import { RankRail } from './RankRail';
import { ResultCard, type Rematch } from './ResultCard';
import { VoyageEventChip } from './VoyageEventCard';
import { FinalRoundChip } from './FinalRoundChip';
import { catchUpTarget, resumePoint } from './replay';
import { SPECTATOR_CATCHUP_SECONDS, SPECTATOR_ISLANDS_SECONDS, SPECTATOR_REVEAL_SECONDS, useAutoAdvance } from './useAutoAdvance';
import { resultRows } from './resultModel';
import { RulesPanel } from './RulesPanel';
import { RulesContext } from './rulesContext';
import { AdvancePips } from './AdvancePips';
import { TideChip } from './TideChip';
import { roundCards } from './roundCard';
import { launchWorks } from './facilityShow';
import type { WorksMode } from '../scene/ships/dockWorksShow';
import { RoundCardShow } from './RoundCardShow';
import { roundLabel, tideStatus } from './tideModel';
import { SealSubmit } from './SealSubmit';
import { PLAYER_ISLAND_RADIUS, seatPosition } from '../../ui/scene/layout';
import type { FitPoint } from '../../ui/scene/CameraRig';
import { around } from '../scene/focusMath';
import { OWN_BADGE_LIFT, OWN_PLATE_REACH } from './stage';
import { seatPlates } from './seatPlates';
import { seaTagPins } from './seaTags';
import { FACILITY_LABELS, SKILL_LABELS, facilityShield, facilityText, skillText } from '../table/v08Text';
import { SHIP_TYPE_LABELS, SHIP_TYPE_TEXT } from '../labels';
import { IslandPeek } from './IslandPeek';
import { backdropTop } from '../scene/islandScenery';
import { playerIslandHeading } from '../../ui/scene/islandShape';
import type { StageEnv } from './stage';
import { useDeployStep } from './useDeployStep';
import { useHudSafe } from './useHudSafe';
import './hudPhone.css';
import './hudPhoneStack.css';
import { usePhone } from './usePhone';
import { useInvestStep } from './useInvestStep';
import { useIslandMoments } from './useIslandMoments';
import { useTideSweep } from './useTideSweep';
import { useRoundResolution } from './useRoundResolution';

// The V0.7 match on the 3D table (docs/ui/v07-event-presentation.md): one table that stays
// mounted from the island draft to the result. Works for every kind of session the app has:
//   • alone against bots, and online: "you" is your own seat;
//   • hot-seat (several people on one device): "you" is whoever has confirmed the handoff for the
//     decision on screen; between turns no one's secrets show (§4, migration plan 5g).
// The table faces the first person at it and does not turn between hot-seat turns.

const SAFE: SafeArea = { top: 70, bottom: 96, left: 24, right: 24 };
const NO_GOODS: Goods = { wood: 0, iron: 0, spice: 0, arms: 0 };

export interface Table3DScreenProps {
  readonly session: GameSession;
  readonly onExit: () => void;
  /** The result card's "play again" (none: only back to the menu). */
  readonly rematch?: Rematch | undefined;
  /** Dev only: answer every decision with its first legal action and skip every show. */
  readonly autoplay?: boolean;
  /**
   * The match was just started on this device (a local match), so every round plays from the first one even when the
   * session is already further on (four bots finish a whole match before the table is up). Without it a table mounted
   * mid-match (online: a reload, a waking phone) skips what is already over.
   */
  readonly fromStart?: boolean;
  /** The result card at the end; the tutorial ends with its host instead. */
  readonly showResult?: boolean;
  /** Told what has finished playing: the last round whose resolution was seen, and the match's end. */
  readonly onShown?: (shownRound: number, ended: boolean) => void;
  /** Told while an already decided round is still being replayed on this table (online: the room may be deciding the next one). */
  readonly onReplaying?: (replaying: boolean) => void;
  /** Rounds in this match (the tutorial plays fewer than the official count). */
  readonly rounds?: number;
  /** Skip the reveal of everyone's islands before round 1. */
  readonly skipIslandReveal?: boolean;
  /** No island moments (production and cost chips) before the investment and the deployment. */
  readonly skipIslandMoments?: boolean;
  /** Invisible marks around each island, so a highlight can frame it (the tutorial's focus). */
  readonly islandMarks?: boolean;
  /** Called once the table has loaded and is on screen. */
  readonly onReady?: () => void;
  /** Told what your decision on screen would submit as you make it (null until it is a legal one). */
  readonly onDraft?: (action: Action | null) => void;
  /** Told when a round's market card has played all its rows. */
  readonly onMarket?: (round: number) => void;
  /** Keep the resolution on its market card (once the rows are in) until released. */
  readonly holdMarket?: boolean;
  /** Told when a round's resolution gets past the wanted flag, to its event card or the role reveal. */
  readonly onStarted?: (round: number) => void;
  /** Told whether your decision is up with nothing still playing in front of it. */
  readonly onCalm?: (calm: boolean) => void;
  /** The round's opening dark-tide sweep has played (tutorial). */
  readonly onSwept?: (round: number) => void;
  /** The round's opening cards wait, not shown, while this holds (tutorial); the decision still waits for them. */
  readonly holdCards?: boolean;
  /** Online rooms: the resolution's presses (「開始航程」, the bill) go on by themselves after this many seconds. */
  readonly autoAdvanceSeconds?: number;
  /** Online spectator stand: every press the show waits for goes on by itself, and no button asks for one. */
  readonly spectator?: boolean;
  /** Told when a round's voyage has shown the result of a player's ship. */
  readonly onVoyage?: (round: number, owner: PlayerId) => void;
  /** Hold the voyage on the ship being shown (the tutorial host is talking about it). */
  readonly holdVoyage?: boolean;
  /** Hold the resolution where it is (the tutorial host is talking about it). */
  readonly holdShow?: boolean;
  /** Keep the voyage event card on screen, un-shrunk, until released. */
  readonly holdEvent?: boolean;
  /** The resolution's skip buttons cannot be pressed. */
  readonly lockSkips?: boolean;
  /** Hide the voyage event card for now (something else is up in the middle of the table). */
  readonly hideEvent?: boolean;
  /** Keep your decision off the table for now: the camera stays on the overview (the tutorial host is talking about the table). */
  readonly holdDecision?: boolean;
}

export function Table3DScreen({ session, onExit, rematch, autoplay = false, fromStart = false, showResult = true, onShown, onReplaying, rounds = RULES_CURRENT.rounds, skipIslandReveal = false, skipIslandMoments = false, islandMarks = false, onReady, onDraft, onMarket, holdMarket = false, holdEvent = false, lockSkips = false, hideEvent = false, holdShow = false, holdVoyage = false, holdDecision = false, onVoyage, onStarted, onCalm, onSwept, holdCards = false, autoAdvanceSeconds, spectator = false }: Table3DScreenProps) {
  const snap = useSession(session);
  const [ready, setReady] = useState(false);
  // The match's own rules: the official ones unless the session plays an experiment (the V0.8 prototype).
  const rules = snap.rules ?? RULES_CURRENT;

  const people = useMemo(() => snap.players.filter((p) => p.kind === 'local-human'), [snap.players]);
  const hotSeat = people.length > 1;
  // Nobody presses anything (the online spectator stand, a local match of bots only): the show plays on by itself.
  const watching = spectator || (fromStart && !autoplay && people.length === 0);
  const facing = people[0]?.id ?? snap.players[0]?.id ?? null;

  // Hot-seat: each decision waits until its player confirms they are the one at the device.
  const request = snap.requests[0];
  const [confirmed, setConfirmed] = useState<number | null>(null);
  const seatOnScreen = request?.context.decision.playerId ?? null;
  const unlocked = request !== undefined && (!hotSeat || confirmed === request.id);
  // The seat whose secrets may show: your own seat when one person plays here; nobody for an
  // online spectator (no seat of their own).
  const viewer: PlayerId | null = hotSeat ? (unlocked ? seatOnScreen : null) : (people[0]?.id ?? null);

  useEffect(() => {
    if (!autoplay || !request) return;
    // StrictMode runs effects twice in development: submit only while the request is still open.
    if (session.getSnapshot().requests.some((r) => r.id === request.id)) session.submit(request.id, request.context.legalActions[0]!);
  }, [autoplay, request, session]);

  // Island draft, then everyone's islands revealed at once, before round 1.
  const chosen = snap.events.find((e) => e.type === 'islands-chosen');
  // Mounting into a match already under way (reload, waking phone) skips what is already over.
  const [resumed] = useState(() => (autoplay || fromStart ? { roundsSeen: 0, islandsSeen: false } : resumePoint(snap.events)));
  const [islandsSeen, setIslandsSeen] = useState(skipIslandReveal || resumed.islandsSeen);
  const showIslands = !autoplay && chosen?.type === 'islands-chosen' && !islandsSeen;
  // A spectator presses nothing: the reveal closes by itself.
  const islandsLeft = useAutoAdvance(watching && ready && showIslands ? 'islands' : null, SPECTATOR_ISLANDS_SECONDS, () => setIslandsSeen(true));

  // A round is resolved in one go once the last decision is in; replay it step by step and hold
  // the table until it has been seen.
  const [dismissed, setDismissed] = useState(resumed.roundsSeen);
  const decidedRound = useMemo(() => {
    const rounds = snap.events.flatMap((e) => (e.type === 'roles-revealed' && e.round > dismissed ? [e.round] : []));
    return rounds.length > 0 ? Math.min(...rounds) : null;
  }, [snap.events, dismissed]);
  // A local match: a round's resolution waits for its opening (the island reveal, the islands' moments, the tide's
  // sweep, the round's cards) to have played. A person's decision keeps that order by itself; a table of bots has
  // decided rounds ahead, so without this their openings would be skipped (`calm` below opens each round).
  const [openedRound, setOpenedRound] = useState(0);
  const opening = fromStart && !autoplay && decidedRound !== null && decidedRound > openedRound ? decidedRound : null;
  const resolvingRound = opening === null ? decidedRound : null;
  useEffect(() => {
    if (autoplay && resolvingRound !== null) setDismissed(resolvingRound);
  }, [autoplay, resolvingRound]);
  const holding = resolvingRound !== null;
  // A spectator presses nothing and the room does not wait for the replay: once the room has resolved
  // a newer round and the replay still runs on, the table skips ahead so the newest round plays in full.
  const catchUp = spectator ? catchUpTarget(snap.events, resolvingRound) : null;
  useAutoAdvance(catchUp === null ? null : `catch-up-${resolvingRound}`, SPECTATOR_CATCHUP_SECONDS, () => setDismissed((d) => Math.max(d, catchUp ?? d)));

  const ids = useMemo(() => snap.players.map((p) => p.id), [snap.players]);
  const names = useMemo(() => new Map(snap.players.map((p) => [p.id, p.name])), [snap.players]);
  const nameOf = useCallback((id: PlayerId) => names.get(id) ?? id, [names]);

  const phase = request?.context.decision.phase;
  const free = !holding && !showIslands && unlocked && !autoplay && !holdDecision;
  const drafting = free && phase === 'island-choice' ? request : null;
  // Who still has to confirm the device before their decision shows (hot-seat).
  const handoffTo = hotSeat && request && !unlocked && !holding && !showIslands && !autoplay ? seatOnScreen : null;

  const seatsBoard = useMemo(() => buildBoard(ids, snap.startingCash, snap.events, rules), [ids, snap.events, snap.startingCash, rules]);
  // Nobody at this device plays (spectator stand, bot match): the nearest seat is only the camera's side, not "你".
  const noViewer = people.length === 0;
  const seats = useMemo(
    () =>
      beatSeats(
        snap.players,
        facing,
        Object.fromEntries(ids.map((id) => [id, seatsBoard.players[id]?.buildings ?? []])),
        Object.fromEntries(ids.map((id) => [id, seatsBoard.players[id]?.island ?? null])),
      ).map((seat) => (noViewer ? { ...seat, isViewer: false } : seat)),
    [snap.players, facing, ids, seatsBoard, noViewer],
  );
  const { angles, laneOf } = useTableLayout(seats);
  const colorOf = (id: PlayerId) => seats.find((s) => s.id === id)?.color ?? '#888';

  const weatherEvent = useMemo(
    () => (resolvingRound === null ? null : (snap.events.find((e) => e.type === 'voyage-event-revealed' && e.round === resolvingRound) ?? null)),
    [snap.events, resolvingRound],
  );
  // V0.8 prototype: an event's boss side, shown where the voyage event's card is.
  const roundCardList = useMemo(
    // At the resolution only a boss side replaces the plain event card; 暗潮將至 and the last round were shown as the round began.
    () => (resolvingRound === null || autoplay || !eventsOn(rules) ? [] : roundCards(snap.events, resolvingRound, rules).filter((c) => c.kind === 'voyage' && c.boss)),
    [snap.events, resolvingRound, autoplay, rules],
  );
  const resolution = useRoundResolution({
    events: snap.events,
    privateEvents: snap.privateEvents,
    round: autoplay ? null : resolvingRound,
    paused: holdShow,
    holdMarket,
    holdEvent,
    lockSkips,
    hideEvent,
    holdVoyage,
    seats,
    angles,
    laneOf,
    // The resolution shows to the whole table: on a hot-seat device no one's secrets.
    viewer: hotSeat ? null : viewer,
    nameOf,
    weather: weatherEvent?.type === 'voyage-event-revealed' ? weatherEvent.event : null,
    ...(roundCardList.length > 0 ? { cards: roundCardList } : {}),
    onFinish: () => setDismissed((d) => Math.max(d, resolvingRound ?? d)),
    ...(watching ? { autoFlow: true, autoAdvanceSeconds: SPECTATOR_REVEAL_SECONDS } : autoAdvanceSeconds === undefined ? {} : { autoAdvanceSeconds }),
  });
  // While a decided round waits for its opening, the table stands where its decisions were made: before its roles are revealed.
  const openingCut = useMemo(() => (opening === null ? null : snap.events.findIndex((e) => e.type === 'roles-revealed' && e.round === opening)), [snap.events, opening]);
  const events = useMemo(() => snap.events.slice(0, openingCut ?? resolution.cutoff), [snap.events, openingCut, resolution.cutoff]);
  useEffect(() => {
    if (resolution.marketDone && resolvingRound !== null) onMarket?.(resolvingRound);
  }, [resolution.marketDone, resolvingRound, onMarket]);
  useEffect(() => {
    if (resolution.outcomeOf !== null && resolvingRound !== null) onVoyage?.(resolvingRound, resolution.outcomeOf);
  }, [resolution.outcomeOf, resolvingRound, onVoyage]);
  useEffect(() => {
    // The stage is only this round's once it has been reset for it (until then it is the last round's).
    if ((resolution.stage === 'event' || resolution.stage === 'reveal') && resolvingRound !== null && resolution.stageRound === resolvingRound) onStarted?.(resolvingRound);
  }, [resolution.stage, resolution.stageRound, resolvingRound, onStarted]);
  // The round's bill rings up like a till.
  useEffect(() => {
    if (resolution.stage === 'receipt' && resolvingRound !== null && resolution.stageRound === resolvingRound) soundEngine.playSfx('bill-register');
  }, [resolution.stage, resolution.stageRound, resolvingRound]);
  const board = useMemo(() => buildBoard(ids, snap.startingCash, events, rules), [ids, events, snap.startingCash, rules]);
  // A building rising on someone's island: hammering, then a chime as it finishes.
  useCountSound(
    events.reduce((n, e) => n + (e.type === 'buildings-built' ? e.builds.length : 0), 0),
    'build',
  );

  // V0.8 prototype: 暗潮將至 and the last round's card come up as the round begins, before anyone decides (the card is
  // public before the investment, and both change what to load): once per round, ahead of the islands' moments.
  const startCards = useMemo(
    () => (eventsOn(rules) && board.round >= 1 ? roundCards(snap.events, board.round, rules).filter((c) => c.kind !== 'voyage') : []),
    [snap.events, board.round, rules],
  );
  const bossNow = useMemo(() => (eventsOn(rules) ? (roundCards(snap.events, board.round, rules).find((c) => c.kind === 'voyage' && c.boss) ?? null) : null), [snap.events, board.round, rules]);
  // V0.8 prototype: the last round's effect, kept in view as a chip once it is turned up (like the voyage event).
  const finalNow = useMemo(() => {
    const card = eventsOn(rules) && board.round >= 1 ? roundCards(snap.events, board.round, rules).find((c) => c.kind === 'final') : undefined;
    return card?.kind === 'final' ? card : null;
  }, [snap.events, board.round, rules]);
  // V0.8 prototype: what 暗潮將至 took from the warehouses as the round before ended plays first, ahead of this round's card.
  const sweep = useTideSweep({
    events: snap.events,
    round: board.round,
    free: ready && !holding && !showIslands && !autoplay,
    angleOf: (id) => angles[laneOf(id)]!,
    ids,
    startingCash: snap.startingCash,
    rules,
    tide: tideStatus(snap.events).tide,
  });
  useEffect(() => {
    if (sweep.swept > 0) onSwept?.(sweep.swept);
  }, [sweep.swept, onSwept]);
  const [cardRound, setCardRound] = useState(0);
  const cardUp = ready && !holding && !showIslands && !autoplay && !sweep.blocking && startCards.length > 0 && cardRound < board.round;
  // The islands that change production or costs get their moment first: at the round's start and at the launch.
  const moments = useIslandMoments({
    events: snap.events,
    board,
    free: ready && !holding && !showIslands && !autoplay && !cardUp && !sweep.blocking,
    angleOf: (id) => angles[laneOf(id)]!,
    skipFirstOpening: islandMarks,
    skip: skipIslandMoments,
    rules,
    viewer,
  });
  // The decision is really usable now: loaded, replay over, and the island moments before it played
  // (the draft has none). An online room starts its clock from here, not from when it was sent.
  const shownId = free && ready && request && (phase === 'island-choice' || (!moments.blocking && !cardUp && !sweep.blocking)) ? request.id : null;
  useEffect(() => {
    if (shownId !== null) session.decisionShown?.(shownId);
  }, [shownId, session]);
  // A submitted decision stays on the bar under its sealed seal while the others decide: submitting
  // keeps the step's chips (SealSubmit), and the next decision or the round's show replaces them.
  const sealable = useRef<ReactNode>(null);
  const [sealed, setSealed] = useState<ReactNode>(null);
  // Only the visible seat's own cargo (§4); hidden between hot-seat turns.
  const loaded = viewer ? snap.privateEvents.filter((e) => e.type === 'cargo-loaded' && e.playerId === viewer && e.round === board.round) : [];
  const lastLoaded = loaded[loaded.length - 1];
  const cargoNow = lastLoaded?.type === 'cargo-loaded' ? lastLoaded.cargo : NO_GOODS;
  const env: StageEnv | null =
    free && !moments.blocking && !cardUp && !sweep.blocking && request && viewer && (phase === 'invest' || phase === 'role-deployment')
      ? {
          request,
          board,
          seats,
          angles,
          laneOf,
          viewer,
          nameOf,
          cargo: cargoNow,
          submit: (a: Action) => {
            setSealed(sealable.current);
            // The wax seal is pressed as the decision is actually sent (not when the reminder holds it back).
            soundEngine.playSfx('seal');
            session.submit(request.id, a);
          },
          ...(onDraft ? { onDraft } : {}),
        }
      : null;
  const invest = useInvestStep(env);
  const deploy = useDeployStep(env);
  const step = invest ?? deploy;
  useEffect(() => {
    sealable.current = step?.sealedChips ?? null;
  });
  const hasStep = step !== null;
  useEffect(() => {
    if (hasStep || holding) setSealed(null);
  }, [hasStep, holding]);

  // Ships: at the dock while the round is decided; the resolution moves them out to sea.
  const launched: TableShip[] = board.ships.map((s) => {
    // The ships stay at the dock until the resolution sends them out.
    // Outside the round show a ship waits at the dock, except one that left in an earlier round (a freighter) and still rides at sea
    // while this round is decided. (A ship launched now waits at the dock too, until the show sends it out.)
    const base: TableShip = { id: s.id, owner: s.owner, type: s.type, state: holding ? resolution.shipState(s.id) : s.fromEarlier && s.outcome === null ? 'atSea' : 'docked' };
    return step?.ship ? step.ship(base) : base;
  });
  // The ship you are picking and loading (nothing is launched yet while the investment is decided).
  const dockShip: TableShip[] = step?.ownShip && viewer && !launched.some((s) => s.owner === viewer && s.state !== 'atSea') ? [{ id: `dock-${viewer}` as ShipId, owner: viewer, state: 'docked', ...(step.ownShipType ? { type: step.ownShipType } : {}) }] : [];
  // The side shots of your own ship (picking and loading) leave out ships riding at sea, which would crowd in behind it.
  const ships: TableShip[] = [...(step?.sideShot ? launched.filter((s) => s.state !== 'atSea') : launched), ...dockShip];
  // V0.8 prototype: the dock works. Round your own ship while you open its skill (the step says how), and at the launch
  // round every docked ship whose skill was opened this round: the others' are unveiled, your own (which you watched
  // being built) only goes back under.
  const works = useMemo(() => {
    const map = new Map<ShipId, { mode: WorksMode; key: string; skill: boolean }>();
    if (step?.ownWorks && viewer) map.set(`dock-${viewer}` as ShipId, step.ownWorks);
    if (moments.launching) for (const [id, w] of launchWorks(snap.events, board.round, board.ships, viewer)) map.set(id, w);
    return map;
  }, [step?.ownWorks, viewer, moments.launching, snap.events, board.round, board.ships]);
  const stateOf = (id: ShipId) => ships.find((x) => x.id === id)?.state;
  const market = {
    ...marketShow({
      events,
      prices: resolution.marketPrices ?? board.prices,
      weather: board.voyageEvent,
      arrived: board.ships.filter((s) => stateOf(s.id) === 'arrived').map((s) => ({ shipId: s.id, owner: s.owner, angle: angles[laneOf(s.owner)]! })),
    }),
    // The side shots of your own ship would show the market pier at your berth a ship's length away.
    ...(step?.sideShot && viewer ? { hiddenPiers: [angles[laneOf(viewer)]!] } : {}),
  };
  const myCargo = cargoNow;
  const berths = berthsOf(ships);

  const waiting = new Set(snap.waitingOn);
  const deciding = !holding && snap.status === 'running' && board.round > 0;
  // V0.8 prototype: while the tide carries the warehouses off, the plates hold the stock it is counting down (not yet the new round's production).
  const sweepStock = sweep.stock;
  const plateBoard = sweepStock === null ? board : { ...board, players: Object.fromEntries(Object.entries(board.players).map(([id, p]) => [id, { ...p, stock: sweepStock[id] ?? p.stock }])) };
  const plates = seatPlates(
    seats,
    angles,
    plateBoard,
    (id) => (deciding ? (waiting.has(id) ? t('resolve.thinking') : t('resolve.decided')) : ''),
    false,
    (id) => (board.players[id]?.cash ?? 0) + (resolution.cashBonus[id] ?? 0),
    (id) => board.players[id]?.island ?? null,
  );
  const islandBadges = islandBadgePins(seats, angles, (id) => board.players[id]?.island ?? null);
  const marks = useMemo(() => (islandMarks ? islandMarkPins(seats.map((s) => ({ id: s.id, angle: angles[laneOf(s.id)]! }))) : []), [islandMarks, seats, angles, laneOf]);
  // While the wanted flag stands (its pole reaches up over the island's name badge), the island badges step aside.
  const badgesNow = resolution.stage === 'wanted' ? islandBadges.map((pin) => ({ ...pin, hidden: true })) : islandBadges;
  // A shot too close for the other islands to be on screen: the standings carry their cash, goods and status.
  const closeShot = step?.closeShot === true;
  // A phone's close shot: the others' plates step aside too, but the standings stay folded (排行 opens them).
  const rivalsFolded = step?.rivalsFolded === true;
  const viewerId = seats.find((s) => s.isViewer)?.id;
  const closeUp = closeShot || rivalsFolded;
  // In a close shot the island's front rim is under the decision bar: the player's own plate sits on the island, below the build button.
  const [ownX, , ownZ] = viewerId ? seatPosition(angles[laneOf(viewerId)]!) : [0, 0, 0];
  const stepAside = (pin: TablePin): TablePin => {
    if (!closeUp) return pin;
    if (step?.bareShot && (pin.id === `seat-${viewerId}` || pin.id === `island-${viewerId}`)) return { ...pin, hidden: true };
    if (pin.id === `seat-${viewerId}`) return { ...pin, dropWide: false, position: [ownX, 1, ownZ + PLAYER_ISLAND_RADIUS * OWN_PLATE_REACH] };
    // The player's own island badge steps back past the stacks' labels and clocks.
    if (pin.id === `island-${viewerId}`) return { ...pin, position: [pin.position[0], pin.position[1], pin.position[2] - OWN_BADGE_LIFT] };
    return { ...pin, hidden: true };
  };
  const seaTags = seaTagPins(
    board.ships.map((s) => ({
      id: s.id,
      owner: s.owner,
      type: s.type,
      fromEarlier: s.fromEarlier,
      atSea: stateOf(s.id) === 'atSea',
      ...(board.players[s.owner]?.skills.includes(s.type) ? { skill: { label: SKILL_LABELS[s.type], text: skillText(rules, s.type) } } : {}),
    })),
    seats,
    angles,
    laneOf,
    (id) => berths.get(id as ShipId) ?? 0,
  ).map((pin) =>
    // Put away while the round show's badges stand on the ship, or while the step's own tag does (the role buttons).
    closeUp || resolution.pins.some((p) => p.id === `badges-${pin.id.slice(4)}`) || step?.pins.some((p) => p.id === `ship-${pin.id.slice(4)}`) ? { ...pin, hidden: true } : pin,
  );
  const pins = [...plates.map(stepAside), ...seaTags, marketBadgePin(), ...badgesNow.map(stepAside), ...moments.pins, ...sweep.pins, ...(step?.pins ?? []), ...resolution.pins, ...marks];
  // Another player's island can be looked at closely (click it) whenever nothing else is steering the camera.
  const canLook = !step?.camera && !moments.blocking && !resolution.camera && !holding && !cardUp && !sweep.blocking && snap.result === null;
  const [lookedAt, setLookedAt] = useState<PlayerId | null>(null);
  const looked = canLook && lookedAt && seats.some((s) => s.id === lookedAt) ? lookedAt : null;
  useEffect(() => {
    if (!looked) return undefined;
    const leave = (e: KeyboardEvent) => e.key === 'Escape' && setLookedAt(null);
    window.addEventListener('keydown', leave);
    return () => window.removeEventListener('keydown', leave);
  }, [looked]);
  const lookPoints = (id: PlayerId): FitPoint[] => {
    const angle = angles[laneOf(id)]!;
    const [x, , z] = seatPosition(angle);
    const [px, , pz] = platePosition(angle);
    // The island's own backdrop (a mountain, a lighthouse) can stand higher than its rim: keep its top in the picture.
    const top = backdropTop(seats.find((s) => s.id === id)?.island ?? null, playerIslandHeading(angle));
    return [...around([x, 0, z], PLAYER_ISLAND_RADIUS + 2.5), ...(top ? [{ position: islandPoint(angle, top) }] : []), { position: [x, 9, z] }, { position: [px, 0, pz + 3] }];
  };
  const camera = step?.camera ?? moments.camera ?? resolution.camera ?? (looked ? lookPoints(looked) : overviewPoints(angles, seats.map((s) => s.island), true));
  const modelTip = (target: ModelTarget): { title: ReactNode; text: ReactNode } | null => {
    if (target.kind === 'facility') {
      const building = board.players[target.seat]?.facility;
      if (!building) return null;
      const shield = facilityShield(rules, building);
      const owner = target.seat === viewer ? null : nameOf(target.seat);
      return { title: owner === null ? t('resolve.owned.mine', { thing: FACILITY_LABELS[building] }) : t('resolve.owned.other', { owner, thing: FACILITY_LABELS[building] }), text: joinClauses(shield ? [facilityText(rules, building), shield] : [facilityText(rules, building)]) };
    }
    const ship = ships.find((s) => s.id === target.id);
    if (!ship) return null;
    const ownerName = ship.owner === viewer ? null : nameOf(ship.owner);
    const titleOf = (thing: string): string => (ownerName === null ? t('resolve.owned.mine', { thing }) : t('resolve.owned.other', { owner: ownerName, thing }));
    if (!ship.type) return { title: titleOf(t('resolve.ship.generic')), text: '' };
    const open = board.players[ship.owner]?.skills.includes(ship.type) ?? false;
    const extra = SHIP_TYPE_TEXT[ship.type];
    return {
      title: titleOf(SHIP_TYPE_LABELS[ship.type]),
      text: (
        <>
          {extra && <>{extra}<br /></>}
          {open ? t('resolve.skill.open', { skill: SKILL_LABELS[ship.type], text: skillText(rules, ship.type) }) : t('resolve.skill.closed', { skill: SKILL_LABELS[ship.type] })}
        </>
      ),
    };
  };

  const marketRef = useRef<HTMLDivElement>(null);
  const dockRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const tideRef = useRef<HTMLDivElement>(null);
  // On a phone the dark tide's chip is a row of its own under the market strip (hudPhone.css), so it counts as HUD there.
  const phone = usePhone();
  const topHud = useMemo(() => (phone ? [marketRef, tideRef] : [marketRef]), [phone]);
  // A phone's rows hang from the market strip's bottom edge (--market-bottom), and its hand stands on the bar's top
  // edge, however many rows the bar's chips take (--bar-rise).
  useEffect(() => {
    const update = () => {
      const bottom = marketRef.current?.getBoundingClientRect().bottom;
      if (bottom !== undefined) document.documentElement.style.setProperty('--market-bottom', `${Math.round(bottom)}px`);
      const bar = barRef.current;
      // Its laid-out box, not its rectangle on screen: the bar slides in when a step arrives.
      if (bar) document.documentElement.style.setProperty('--bar-rise', `${Math.round(bar.offsetHeight + (Number.parseFloat(getComputedStyle(bar).bottom) || 0))}px`);
    };
    update();
    const timer = setInterval(update, 300);
    window.addEventListener('resize', update);
    return () => {
      clearInterval(timer);
      window.removeEventListener('resize', update);
    };
  }, []);
  const bottomHud = useMemo(() => [dockRef, barRef], []);
  const safe = useHudSafe(topHud, bottomHud, SAFE);

  // The decision is really up (its islands' moments played, the round's cards put away) for the tutorial host to talk about it.
  const calm = ready && !holding && !showIslands && !autoplay && !moments.blocking && !sweep.blocking && !cardUp;
  useEffect(() => onCalm?.(calm), [onCalm, calm]);
  useEffect(() => {
    if (calm) setOpenedRound((r) => Math.max(r, board.round));
  }, [calm, board.round]);

  // Over once every decided round has been seen (a table of bots finishes the match long before its replay does).
  const finished = decidedRound === null && snap.result !== null;
  useEffect(() => onShown?.(dismissed, finished), [onShown, dismissed, finished]);
  useEffect(() => onReplaying?.(holding), [onReplaying, holding]);
  const resultUp = ready && finished && showResult;
  // While a round resolves (and on the result) the music steps aside for the effects and the
  // voyage event; it comes back as the next round opens. Leaving the table lets it go.
  const musicHeld = holding || resultUp;
  useEffect(() => soundEngine.holdMusic(musicHeld), [musicHeld]);
  useEffect(() => () => soundEngine.holdMusic(false), []);
  // Once the voyage event is out its bed replaces the waves (rain and thunder, wind, fog music…)
  // until the round's show is over.
  const eventOut = holding && resolution.stageRound === resolvingRound && resolution.stage !== null && resolution.stage !== 'wanted';
  // A dark side's round gets its tide's tense bed instead of the plain event's.
  const bossRound = snap.events.some((e) => e.type === 'boss-event' && e.round === resolvingRound);
  const eventBed = eventOut && weatherEvent?.type === 'voyage-event-revealed' ? eventBedFor(weatherEvent.event, bossRound) : null;
  useEffect(() => () => soundEngine.setEventBed(null), []);
  // V0.8: the round cards' and the tide's sounds are cut onto their shows' moments, so they are loaded ahead.
  useEffect(() => soundEngine.preload(SHOW_SOUNDS), []);
  const rows = useMemo(() => (snap.result ? resultRows(snap.events, snap.result, snap.startingCash, rules) : []), [snap.result, snap.events, snap.startingCash, rules]);
  const winners = useMemo(() => new Set(snap.result?.winners ?? []), [snap.result]);

  // The voyage log, for whoever wants to read back what happened.
  const [logOpen, setLogOpen] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const shipOwnerName = (id: ShipId) => {
    const owner = snap.events.flatMap((e) => (e.type === 'ships-launched' ? e.ships : [])).find((s) => s.id === id)?.owner;
    return owner ? t('resolve.owned.other', { owner: nameOf(owner), thing: t('resolve.ship.generic') }) : id;
  };
  const logLines = events.flatMap((e) => eventLine(e, { nameOf, shipOf: shipOwnerName })?.split('\n') ?? []);

  const waitingNames = snap.waitingOn.filter((id) => id !== seatOnScreen).map(nameOf);
  const tide = useMemo(() => tideStatus(events), [events]);
  // V0.8 prototype: the dark-tide season has begun (the rounds after 暗潮將至).
  const tideSeason = tide.tide !== null && tide.risingRound !== null && board.round > tide.risingRound;
  // V0.8 prototype: the 暗潮將至 round itself: the sea begins to turn and stands high round the islands until the round's end.
  // It waits for the round's card: the water's colour would give the tide away before the card turns it up.
  const tideRising = tide.risingRound !== null && board.round === tide.risingRound && !finished && (startCards.length === 0 || cardRound >= board.round);
  // V0.8: the 暗潮將至 round's high water (TideOmen) is heard too, its slow swells in place of the waves.
  const bed = bedNow(eventBed, tideRising);
  useEffect(() => soundEngine.setEventBed(bed), [bed]);
  // V0.8: the match's track turns with it: the dark variation through the dark-tide season, the dash in the last round.
  const theme = matchMusic({ tideSeason, finalRound: finalNow !== null });
  useEffect(() => soundEngine.setMatchMusic(theme), [theme]);
  useEffect(() => () => soundEngine.setMatchMusic(null), []);
  // V0.8 prototype: the building each seat has raised, for the islands.
  const skills = useMemo(() => Object.fromEntries(ids.map((id) => [id, board.players[id]?.skills ?? []])), [ids, board]);
  const facilities = useMemo(() => Object.fromEntries(ids.map((id) => [id, board.players[id]?.facility ?? null])), [ids, board]);
  const idle = !holding && !step && !finished && !drafting && !showIslands && !handoffTo && !moments.blocking && !sweep.blocking && !holdDecision;

  return (
    <RulesContext.Provider value={rules}>
    <div className="beat-preview">
      <TableCanvas
        seats={seats}
        weather={board.voyageEvent}
        tide={tideSeason || tideRising ? tide.tide : null}
        tideRising={tideRising}
        {...(works.size > 0 ? { works } : {})}
        facilities={facilities}
        facilityPulses={resolution.facilityPulses}
        skills={skills}
        skillPulses={resolution.skillPulses}
        warmSkills={rules.v08.skills === 1}
        ships={ships}
        cameraPoints={camera}
        {...(step?.cameraRig ? { camera: step.cameraRig(safe) } : {})}
        safe={safe}
        pins={pins}
        onReady={() => {
          setReady(true);
          onReady?.();
        }}
        dim={step?.dim ?? false}
        pulses={moments.pulses}
        market={market}
        {...(finished ? { ringed: winners } : resolution.ringed ? { ringed: resolution.ringed } : {})}
        {...(resolution.wrapShip ? { wrapShip: resolution.wrapShip } : {})}
        {...(step?.onSelectShip ? { onSelectShip: step.onSelectShip } : {})}
        {...(resolution.onTableClick ? { onClick: resolution.onTableClick } : {})}
        modelTip={modelTip}
        {...(canLook ? { onSelectIsland: (id: PlayerId) => setLookedAt((was) => (was === id ? null : id)) } : {})}
      >
        {step?.scene}
        {sweep.scene}
        {board.ships
          // Cargo rides on the deck until the ship has arrived or sunk; then the beat shows it.
          .filter((s) => stateOf(s.id) === 'docked' || stateOf(s.id) === 'sailing' || stateOf(s.id) === 'atSea')
          .map((s) => {
            // Only the ship launched this round and still at the viewer's own disposal shows its real cargo (§4): a freighter
            // that sailed earlier carries goods loaded in a round whose private view is gone.
            const own = s.owner === viewer && !s.fromEarlier;
            return (
            // The viewer's ship shows its cargo; others carry one tarp bundle: neither goods nor count are public (§4).
            <ShipCargo
              key={`cargo-${s.id}`}
              angle={angles[laneOf(s.owner)]!}
              load={own ? myCargo : { ...NO_GOODS, wood: 1 }}
              capacity={own ? GOODS.reduce((n, g) => n + myCargo[g], 0) : 1}
              covered={!own}
              state={stateOf(s.id) ?? 'sailing'}
              berth={berths.get(s.id) ?? 0}
            />
            );
          })}
        {resolution.scene}
      </TableCanvas>

      <MarketStrip ref={marketRef} board={board} prices={resolution.marketPrices} changed={resolution.changedGoods} />
      {looked && <IslandPeek seat={seats.find((s) => s.id === looked)!} board={board} rules={rules} cash={(board.players[looked]?.cash ?? 0) + (resolution.cashBonus[looked] ?? 0)} onClose={() => setLookedAt(null)} />}
      <div className="t3-menu">
        <span className="t3-round-wrap">
        <span data-focus="round" className="t3-round">
          {/* 「・最後一回合」 is a part of its own: a phone has no room for it beside the chips (hudPhoneStack.css). */}
          {roundLabel(board.round, rounds, tide, eventsOn(rules))
            .split(/(?=[・·])/)
            .map((part, i) => (i === 0 ? part : <span key={part} className="round-tail">{part}</span>))}
        </span>
          {/* The event deck's two advance cards: how far the match has come (its length is not known in advance). */}
          {ready && board.round > 0 && eventsOn(rules) && <AdvancePips status={tide} />}
        </span>
        {ready && board.round > 0 && (
          <RankRail
            seats={seats}
            board={board}
            rules={rules}
            cashOf={(id) => (board.players[id]?.cash ?? 0) + (resolution.cashBonus[id] ?? 0)}
            status={(id) => (deciding ? (waiting.has(id) ? t('resolve.thinking') : t('resolve.decided')) : '')}
            rankStep={events.filter((e) => e.type === 'round-ended').length}
            forceOpen={closeShot && step?.bareShot !== true}
            forceClosed={step?.bareShot === true}
          />
        )}
        <button type="button" data-focus="rules" title={t('resolve.menu.rules')} aria-label={t('resolve.menu.rules')} aria-expanded={rulesOpen} onClick={() => setRulesOpen(true)}>
          <BookIcon />
        </button>
        <button type="button" data-focus="log" title={t('resolve.menu.log')} aria-label={t('resolve.menu.log')} aria-expanded={logOpen} onClick={() => setLogOpen(!logOpen)}>
          <LogIcon />
        </button>
        <SoundToggle />
        <button type="button" title={t('resolve.menu.leave')} aria-label={t('resolve.menu.leave')} onClick={onExit}>
          <ExitIcon />
        </button>
      </div>

      {!ready && <div className="t3-loading">{t('resolve.loading')}</div>}
      {ready && step?.dock && (
        <div ref={dockRef} data-focus="hand" className="dep-dock">
          {step.dock}
        </div>
      )}
      {ready && (
        <div ref={barRef} data-focus="bar" className="inv-bar">
          {step?.bar}
          {holding && resolution.bar}
          {idle && sealed !== null && (
            <>
              <span className="sealed-choice">{sealed}</span>
              <SealSubmit sealed />
            </>
          )}
          {idle && <span>{snap.status === 'running' ? (waitingNames.length > 0 ? t('resolve.waiting', { names: joinList(waitingNames) }) : t('resolve.settling')) : ''}</span>}
          {snap.error && <span className="t3-error">{t('resolve.error', { error: snap.error })}</span>}
        </div>
      )}

      {ready && step?.overlay}
      {ready && resolution.overlay}
      {/* The voyage event is public from the round's start (§5): it stays in view while investing and deploying. */}
      <div className="hud-events">
        {ready && !holding && !finished && board.round > 0 && board.voyageEvent && <VoyageEventChip event={board.voyageEvent} {...(bossNow ? { boss: { title: bossNow.title, text: bossNow.lines.join(t('resolve.lines.join')) } } : {})} />}
        {ready && !holding && !finished && finalNow && <FinalRoundChip title={finalNow.title} lines={finalNow.lines} />}
      </div>
      {cardUp && !holdCards && <RoundCardShow key={board.round} cards={startCards} auto={watching} onDone={() => setCardRound(board.round)} />}
      {ready && !finished && tideSeason && <div className="tide-season" aria-hidden="true" />}
      {/* V0.8 prototype: the dark tide (its two candidates, then the one picked) stays in view the whole match. */}
      {ready && !finished && board.round > 0 && tide.candidates.length > 0 && <TideChip ref={tideRef} status={tide} round={board.round} />}
      {ready && drafting && <IslandDraft key={drafting.id} context={drafting.context} onSubmit={(a) => session.submit(drafting.id, a)} />}
      {ready && showIslands && chosen?.type === 'islands-chosen' && <IslandReveal islands={chosen.islands} seats={seats} onClose={() => setIslandsSeen(true)} {...(watching ? { watchingLeft: islandsLeft } : {})} />}
      {resultUp && (
        <ResultCard
          rows={rows}
          nameOf={nameOf}
          colorOf={colorOf}
          viewer={hotSeat ? null : viewer}
          rounds={rounds}
          onRestart={onExit}
          rematch={rematch}
          feedbackMode={autoplay ? undefined : matchMode(snap.players)}
        />
      )}

      {ready && handoffTo && (
        <div className="beat-backdrop handoff-backdrop" role="dialog" aria-modal="true" aria-label={t('resolve.handoff.aria')}>
          <div className="beat-card handoff">
            <p>{t('resolve.handoff.pass')}</p>
            <h1 style={{ color: colorOf(handoffTo) }}>{nameOf(handoffTo)}</h1>
            <p className="handoff-note">{t('resolve.handoff.note')}</p>
            <button type="button" className="primary" onClick={() => request && setConfirmed(request.id)}>
              {t('resolve.handoff.start', { name: nameOf(handoffTo) })}
            </button>
          </div>
        </div>
      )}

      {rulesOpen && <RulesPanel onClose={() => setRulesOpen(false)} />}
      {logOpen && (
        <aside className="v7-log t3-log" aria-label={t('resolve.menu.log')}>
          <button className="v7-btn close" onClick={() => setLogOpen(false)}>
            {t('resolve.log.close')}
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
    </div>
    </RulesContext.Provider>
  );
}
