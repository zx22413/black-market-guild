import { WORKS_SCRIPT, type WorksMode } from '../scene/ships/dockWorksShow';
import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { setInvestStage } from '../analytics/investStage';
import { joinList, t } from '../../i18n';
import { GOODS, producedFor, type BuildingId, type GoodId, type MaterialAction, type ShipTypeId } from '../../v07/game';
import { PLAYER_ISLAND_RADIUS, seatPosition } from '../../ui/scene/layout';
import type { FitPoint, SafeArea } from '../../ui/scene/CameraRig';
import { shipPose } from '../../ui/scene/Ships';
import { BUILDING_LABELS, BUILDING_TEXT, GOOD_LABELS, SHIP_TYPE_LABELS } from '../labels';
import { around } from '../scene/focusMath';
import { Facility } from '../scene/Facility';
import { LotHaze } from '../scene/LotHaze';
import { MaterialPanel } from './MaterialPanel';
import { StockPanel } from './StockPanel';
import { sweptAtRoundEnd } from '../table/tideSweep';
import { FACILITY_LABELS, SKILL_LABELS, skillText } from '../table/v08Text';
import { BuildingPreview, DECK_Y, ShipCargo, Warehouse, deckSlot, stackTop, warehouseLocal } from '../scene/InvestIsland';
import { ShipSideCamera, warehouseCentre } from '../scene/ShipSideCamera';
import { SIDE_SCALE, scaledAbout } from '../scene/sideScale';
import { ISLAND_PLATEAU, islandPoint, type TablePin } from '../scene/TableCanvas';
import {
  EMPTY_CHOICE,
  actionFor,
  buildOptions,
  canBuildAny,
  canLoad,
  investNotes,
  investOptions,
  investSummary,
  investTodo,
  loadOne,
  NO_LOAD,
  stockSplit,
  todoReminders,
  reminderReturn,
  unloadOne,
  unloadedBy,
  withBuild,
  withMaterial,
  withRaise,
  canRaise,
  materialCards,
  withCargoAboard,
  shipSkills,
  protectChoices,
  sellChoices,
  withShipType,
  type InvestChoice,
} from '../table/investChoice';
import { cargoCards } from '../table/cargoCards';
import { shipCards, shipEffect } from '../table/shipChoice';
import { ReminderDialog } from '../table/ReminderDialog';
import { isHintSeen, isReminderSkipped, markHintSeen, setReminderSkipped } from '../table/reminderSettings';
import { GoodCount, GoodIcon } from './GoodIcon';
import { CRATE_SIZE } from '../scene/CrateModel';
import { MINT_SECONDS } from '../scene/mintMath';
import { NoteBadge } from './NoteBadge';
import { RestockTag } from './RestockTag';
import { nextProductionRound } from '../table/restock';
import { ArrowIcon, CloseIcon, CrateIcon, Flow, HouseIcon, IconDisc, InfoIcon, tokenIconUrl } from './icons';
import { FACILITY_LOT } from '../scene/facilityLot';
import { LockHint } from './LockHint';
import { usePhone } from './usePhone';
import { SealSubmit } from './SealSubmit';
import { CargoHand } from './CargoHand';
import { ShipArrival, useShipArrival } from './ShipArrival';
import { ArrivalTitle, STEP_ARRIVAL, useStepArrival } from './StepArrival';
import { RaiseDice, SKILL_STATE, ShipHand, ShipInfo, type ShipPick } from './ShipPicker';
import { soundEngine } from '../audio/soundEngine';
import { OWN_PLATE_REACH, type StageEnv, type StageParts } from './stage';
import { cardArtUrl } from './cardArt';

// The investment on your own island (docs/ui/v07-event-presentation.md §1.3): building cards,
// warehouse crates onto the docked ship, gold glow on what is still undone, a reminder before
// submitting something unfinished.


/** The round's steel-drum phrase plays first; the warehouse's crates land when it is done. */
const ROUND_OPEN_MS = 650;
/** When a stack's production count pops up (its column's place in the warehouse row staggers them). */
const mintChipDelay = (column: number): number => 150 + column * 120;
/** The ship-bay shots look from the sea side: the build button stands in island space this far out, between the warehouse and the dock. */
const BUILD_BUTTON_Z = 9.5;
/** The standings stand open at the right in a close shot (RankRail): the loading shot keeps the ship clear of them. */
const RANK_RAIL_ROOM = 215;
/** The room the material panel takes on the left of a wide screen (materialPanel.css: 12 + 300, and a gap). */
const MATERIAL_PANEL_ROOM = 324;
/** How long a ship's effect show lasts (ms): the flight, the rows one after another, the count, the note. */
const SHIP_FX_MS = 2600;
/** The ship pick's info card stands in the free column at the right (shipPicker.css `.ship-info`, wide screens): the ship keeps clear of it. */
const SHIP_INFO_ROOM = 260;
/** Each next pop a little higher, like bubbles rising. */
const BUBBLE_RISE = 0.12;

/** The middle of a building above its lot (island space): where the close-up's clear ring is centred. */
const LOT_FOCUS_HEIGHT = 3;
/** Where 「回到船」 stands from the lot's middle, on the ground toward the close-up's camera (island space x, z): under the building on screen. */
const LOT_BACK_REACH = [1.5, -3] as const;

/** How long the dock works take to go under when the skill's pick is taken back (ms; dockWorksShow's strike). */
const STRIKE_MS = 750;
/** How long the works' whole show takes when a skill is opened (ms; dockWorksShow's build): nothing cuts it short. */
const BUILD_MS = WORKS_SCRIPT.build.end * 1000;

/** The dock works round the viewer's ship; `settled`: a `build` show has played to its end. */
interface OwnWorks {
  readonly mode: WorksMode;
  readonly key: string;
  readonly skill: boolean;
  readonly ship: ShipTypeId;
  readonly settled?: boolean;
}
/** What the step does to the works and the camera once a show that was playing is over. */
interface HeldMoves {
  readonly works: OwnWorks | null;
  readonly lot: boolean;
}

export function useInvestStep(env: StageEnv | null): StageParts | null {
  const active = env?.request.context.decision.phase === 'invest' ? env : null;
  const requestId = active?.request.id ?? null;
  const context = active?.request.context ?? null;
  const options = useMemo(() => (context ? investOptions(context) : []), [context]);
  const [choice, setChoice] = useState<InvestChoice>(EMPTY_CHOICE);
  const [picking, setPicking] = useState(false);
  // Picking a building or "不蓋" both count as dealing with the building; until then it glows.
  const [buildDecided, setBuildDecided] = useState(false);
  // Ship-bay experiment (rules.ships): the ship is picked first, close up, then the cargo is loaded from further back.
  const [phase, setPhase] = useState<'ship' | 'cargo'>('ship');
  // V0.8 prototype: the close-up of the island's building lot. Picking a building goes there (the pick itself stays at
  // the ship, where the cargo and the material cost are) and the camera stays until the player leaves it: the panel's
  // 「回到船」, or taking the pick back. A building that stands can be looked at the same way, in the ship pick too.
  const [lotLook, setLotLook] = useState(false);
  useEffect(() => setLotLook(false), [phase]);
  // The reminder's 「回去補上」 with only the building left undone opens the list of buildings (MaterialPanel's `reveal`).
  const [reveal, setReveal] = useState(0);
  // V0.8 prototype: opening a ship's skill (on its card in the ship pick) raises the dock works round it (the whole
  // show, then they stand open); taking the pick back sends them under again. They belong to that ship: with another
  // ship at the dock they are not on the table, and they stand open when theirs comes back.
  const [works, setWorks] = useState<OwnWorks | null>(null);
  // While the show plays nothing cuts it short: the dock keeps its ship (hovering or picking another card waits), and
  // a pick taken back or changed, or a look at the lot, is held here and done once the show is over.
  const showing = works?.mode === 'build' && works.settled !== true;
  const held = useRef<HeldMoves | null>(null);
  useEffect(() => {
    if (works?.mode !== 'strike') return;
    const timer = setTimeout(() => setWorks(null), STRIKE_MS);
    return () => clearTimeout(timer);
  }, [works]);
  const showKey = showing ? works.key : null;
  useEffect(() => {
    if (showKey === null) return;
    const timer = setTimeout(() => {
      const next = held.current;
      held.current = null;
      if (next) {
        setWorks(next.works);
        setLotLook(next.lot);
      } else setWorks((w) => (w?.key === showKey ? { ...w, settled: true } : w));
    }, BUILD_MS);
    return () => clearTimeout(timer);
  }, [showKey]);
  // The ship at the dock, as the last render knew it: looked away from after its show, the works stand open.
  const dockType = useRef<ShipTypeId | undefined>(undefined);
  useEffect(() => {
    if (works?.mode === 'build' && works.settled === true && dockType.current !== works.ship) setWorks({ ...works, mode: 'open', key: `open-${works.key}` });
  });
  const [shipDecided, setShipDecided] = useState(false);
  // The ship card the pointer is on: the info card describes it, else the one picked.
  const [peekShip, setPeekShip] = useState<ShipPick>(null);
  // Ships picked at least once this round (hovering does not count), and the one whose effect is playing now.
  const [revealed, setRevealed] = useState<ReadonlySet<ShipTypeId>>(() => new Set());
  const [freshShip, setFreshShip] = useState<ShipTypeId | null>(null);
  const freshTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [reminding, setReminding] = useState<readonly string[] | null>(null);
  // Crates a change of building took off the ship, said beside the ship until the next change.
  const [unloaded, setUnloaded] = useState<string | null>(null);
  // This round's production arriving in the warehouse: shown in gold for a moment, then plain.
  const [minting, setMinting] = useState(true);
  // Whether this round made anything here, read when its crates' sound is due, and the warehouse
  // columns whose counts pop up (one bubble each).
  const producing = useRef(false);
  const popping = useRef<readonly number[]>([]);
  const buildArea = useRef<HTMLDivElement>(null);
  // On a phone the building list is a sheet over the bottom of the table (hudPhone.css), not a row on the island.
  const phone = usePhone();
  const sheet = useRef<HTMLDivElement>(null);

  // A new investment (next round) starts from scratch.
  useEffect(() => {
    setChoice(EMPTY_CHOICE);
    setPicking(false);
    setBuildDecided(false);
    setPhase('ship');
    setShipDecided(false);
    setPeekShip(null);
    setWorks(null);
    held.current = null;
    setRevealed(new Set());
    setFreshShip(null);
    setReminding(null);
    setReveal(0);
    setUnloaded(null);
    setMinting(true);
    const timer = setTimeout(() => setMinting(false), MINT_SECONDS * 1000);
    // The round opens with its steel-drum phrase; the island's new crates land in the warehouse after it.
    const pops = popping.current.map((column, i) => setTimeout(() => soundEngine.playSfx('bubble', 1 + i * BUBBLE_RISE), mintChipDelay(column)));
    const opening = requestId === null ? [] : [setTimeout(() => soundEngine.playSfx('round-open'), 0), setTimeout(() => producing.current && soundEngine.playSfx('produce'), ROUND_OPEN_MS), ...pops];
    return () => [timer, ...opening].forEach(clearTimeout);
  }, [requestId]);

  // The quit statistic splits the investment into picking the ship and loading the cargo (analytics/investStage).
  const typedRules = context?.view.rules.ships.enabled === 1;
  // Not cleared on unmount: leaving by the exit button unmounts the match, and its quit record reads this after.
  useEffect(() => {
    setInvestStage(requestId !== null && typedRules ? phase : null);
  }, [requestId, typedRules, phase]);

  // The building list closes on a click anywhere outside it (the table included).
  useEffect(() => {
    if (!picking) return;
    const close = (e: PointerEvent) => {
      const inside = [buildArea.current, sheet.current].some((el) => el?.contains(e.target as Node));
      if (!inside) setPicking(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [picking]);

  // Ship bays: the camera dives from the table to the ship as the pick opens (cameraHandoff) with a wave over the lens
  // (ShipArrival); once it has landed, the step's title and the dealt hand (StepArrival). Once per investment, and only
  // into the ship pick.
  const arrivalKey = context?.view.rules.ships.enabled === 1 && phase === 'ship' ? requestId : null;
  const wave = useShipArrival(arrivalKey);
  const arrival = useStepArrival(arrivalKey);

  // What the choice would submit, for whoever follows along (the tutorial lights 「提交」 when it fits).
  // A raise with nothing left aboard is no action: what is sent then is the same choice without it.
  const sent = choice.raise === true && actionFor(options, choice) === undefined ? { ...choice, raise: false } : choice;
  const draft = active ? (actionFor(options, sent) ?? null) : null;
  const onDraft = active?.onDraft;
  useEffect(() => onDraft?.(draft), [onDraft, draft]);

  if (!active || !context) return null;
  const { board, seats, angles, laneOf, viewer, submit: submitAction } = active;
  // The deciding player's own island (on a hot-seat table it is not always the one in front).
  const home = angles[laneOf(viewer)]!;
  const me = board.players[viewer];
  const builds = buildOptions(context, options, choice.load);
  const split = stockSplit(context, choice);
  const summary = investSummary(context, choice);
  const notes = investNotes(context, choice);
  const action = actionFor(options, sent);

  const send = () => {
    if (!action) return;
    setPicking(false);
    setReminding(null);
    submitAction(action);
  };
  // 「回去補上」 goes to what is left undone: the buildings when the ship is loaded and no building is raised, else the
  // cargo (back at the ship, where the hand is).
  const goBack = () => {
    const to = reminderReturn(todo);
    setReminding(null);
    look(false);
    if (to === 'facility') setReveal((n) => n + 1);
  };
  // Something left undone: remind once before submitting, unless the player turned it off.
  const submit = () => {
    const lines = todoReminders(todo);
    if (lines.length > 0 && !isReminderSkipped('invest-unfinished')) setReminding(lines);
    else send();
  };
  // Load one crate of a good onto the ship: from a click on its stack or on the stack's label.
  const loadGood = (g: GoodId) => {
    markHintSeen('load-cargo');
    setUnloaded(null);
    setChoice((c) => loadOne(options, c, g));
  };
  // V0.8 prototype (not rules): the one material action of the round, and the tradehouse's protected good.
  const materials = materialCards(context);
  // While loading, a building whose crates went onto the ship is out of reach (the panel says so, and nothing nudges).
  const offered = withCargoAboard(materials, context.view.myStock, choice.load);
  const todo = investTodo(options, choice, buildDecided, offered);
  // The gamble's raise is on offer at all this round (its skill open, or being opened now): some legal action carries it.
  const raisable = options.some((a) => a.raise === true);
  const protects = protectChoices(context, choice);
  const sells = sellChoices(options, choice);
  const skills = shipSkills(materials, choice);
  // Take a material action (null: none): a building takes the camera to its lot; a skill raises the works round its
  // ship, which is the one at the dock when it is opened from that ship's card.
  const pickMaterial = (material: MaterialAction | null) => {
    soundEngine.playSfx(material?.kind === 'build' ? 'pick-build' : material?.kind === 'open' ? 'pick-skill' : 'role-pick');
    setChoice((c) => withMaterial(options, c, material));
    const lot = material?.kind === 'build';
    const after = (w: OwnWorks | null): OwnWorks | null =>
      material?.kind === 'open' ? { mode: 'build', key: `build-${Date.now()}`, skill: true, ship: material.ship } : w && w.mode !== 'strike' ? { mode: 'strike', key: `strike-${Date.now()}`, skill: false, ship: w.ship } : w;
    if (!showing) {
      setLotLook(lot);
      setWorks(after);
      return;
    }
    // The same skill opened again over its own show: nothing to change once it is over.
    held.current = material?.kind === 'open' && material.ship === works.ship ? null : { works: after({ ...works, settled: true }), lot };
  };
  const look = (on: boolean) => {
    if (showing) held.current = { works: held.current?.works ?? { ...works, settled: true }, lot: on };
    else setLotLook(on);
  };
  const toggleSkill = (ship: ShipTypeId) => pickMaterial(skills[ship]?.state === 'opening' ? null : { kind: 'open', ship });
  const materialPanelFor = (readOnly: boolean) =>
    materials.length > 0 ? (
      <MaterialPanel
        cards={readOnly ? materials : offered}
        chosen={choice.material ?? null}
        onPick={pickMaterial}
        owned={me?.facility ?? null}
        protects={protects}
        protect={choice.protect ?? actionFor(options, choice)?.protect ?? null}
        onProtect={(good) => setChoice((c) => ({ ...c, protect: good }))}
        sells={sells}
        sell={actionFor(options, choice)?.sell ?? null}
        sellPrice={context.view.rules.v08.tradehouse.buyoutFixed}
        onSell={(good) => setChoice((c) => ({ ...c, sell: good }))}
        readOnly={readOnly}
        looking={lotLook}
        onLook={look}
        reveal={readOnly ? 0 : reveal}
      />
    ) : null;
  // The gamble's raise, on the ship's note while loading: a declaration about this voyage.
  const raise =
    choice.shipType === 'gambler' && (raisable || choice.raise === true)
      ? {
          can: canRaise(options, choice),
          // Not yet possible: either the skill still has to be opened (on the ship's card, this round), or nothing is aboard.
          why: canRaise(options, choice) ? null : choice.material?.kind !== 'open' && canRaise(options, { ...choice, material: { kind: 'open', ship: 'gambler' } }) ? t('invest.invest.openFirst') : t('invest.invest.loadFirst'),
          on: sent.raise === true,
          onToggle: () => {
            soundEngine.playSfx('pick-raise');
            setChoice((c) => withRaise(options, c, c.raise !== true));
          },
        }
      : null;
  // What the picked material action takes from the warehouse, for the stock beside the ship pick.
  const picked = materials.find((c) => choice.material != null && c.material.kind === choice.material.kind && (c.material.kind === 'build' ? choice.material.kind === 'build' && c.material.building === choice.material.building : choice.material.kind === 'open' && c.material.ship === choice.material.ship));
  const spend = picked?.cost ?? (Object.fromEntries(GOODS.map((g) => [g, 0])) as Record<GoodId, number>);
  const dockSkill = choice.shipType ? skills[choice.shipType] : undefined;
  const pickBuild = (build: BuildingId | null) => {
    const next = withBuild(options, choice, build);
    const off = unloadedBy(choice.load, next.load);
    const names = GOODS.filter((g) => off[g] > 0).map((g) => `${off[g]} ${GOOD_LABELS[g]}`);
    setUnloaded(names.length > 0 ? t('invest.invest.unloaded', { names: joinList(names) }) : null);
    setChoice(next);
    setBuildDecided(true);
    setPicking(false);
  };
  // A ship card snaps into place like a role card; a smaller ship takes the crates that no longer fit off the deck.
  // The first time a ship is picked in a round, what the public modifiers do to it plays once (ShipPicker).
  const pickShip = (pick: ShipTypeId | 'none') => {
    const type = pick === 'none' ? null : pick;
    if (type !== null && shipFx.total !== 0 && !revealed.has(type)) {
      setRevealed(new Set([...revealed, type]));
      setFreshShip(type);
      if (freshTimer.current) clearTimeout(freshTimer.current);
      freshTimer.current = setTimeout(() => setFreshShip(null), SHIP_FX_MS);
    }
    if (!shipDecided || type !== (choice.shipType ?? null)) soundEngine.playSfx('role-pick');
    setChoice(withShipType(options, choice, type));
    setShipDecided(true);
  };

  const [hx, , hz] = seatPosition(home);
  const dock = shipPose(home, 'docked').position;
  // The ship-bay experiment draws the warehouse and the deck cargo smaller (sideScale.ts) and places their labels to match.
  const typed = context.view.rules.ships.enabled === 1;
  const shipPhase = typed && phase === 'ship';
  // The raise and a building raised this round change what the voyage pays: the tables read them as picked.
  const shipOptions = typed ? shipCards(context, { raised: sent.raise === true, ...(choice.material?.kind === 'build' ? { building: choice.material.building } : {}) }) : [];
  const shipFx = shipEffect(context);
  // The side shot of the ship, for the pick and the loading alike: in the ship bays the goods are loaded from the
  // cards of the cargo hand (CargoHand), so the island's warehouse is not on the table and the camera stays on the ship.
  const sideView = typed;
  const scale = sideView ? SIDE_SCALE : 1;
  const house = warehouseCentre(home);
  const aroundHouse = scaledAbout([house.x, ISLAND_PLATEAU, house.z], scale);
  const aroundDeck = scaledAbout([dock.x, DECK_Y, dock.z], scale);
  // In a close shot the player's own plate sits on the island under the build button (Table3DScreen): keep it, and the label below it, in the shot.
  const plate: FitPoint = { position: [hx, 0, hz + PLAYER_ISLAND_RADIUS * OWN_PLATE_REACH + 3] };
  // Close shot: your island and your ship at the dock, so the crates are big enough to tell apart.
  // A phone is as narrow as the island is wide, so it crops the island's far sides to bring the
  // crates up to size; the stack labels, clocks and note hang from the crates and spread with it.
  const camera = phone
    ? [...around([hx, 0, hz], PLAYER_ISLAND_RADIUS - 3), ...around([dock.x, 0, dock.z], 5), plate]
    : [...around([hx, 0, hz], PLAYER_ISLAND_RADIUS), ...around([dock.x, 0, dock.z], 7), plate];

  // The ship note sits beside the ship, never on top of it.
  // The warehouse note sits under the player's own plate (Table3DScreen puts it on the island, under the build button).
  const underPlate: readonly [number, number, number] = [hx, 1, hz + PLAYER_ISLAND_RADIUS * OWN_PLATE_REACH];
  const maxBuilt = context.view.rules.buildings.maxPerPlayer;
  const built = me ? me.buildings.length : 0;
  const at = (where: 'warehouse' | 'ship') => notes.filter((n) => n.at === where).map((n) => <NoteBadge key={n.text} chips={n.chips} text={n.text} label={n.label} />);
  const slot = deckSlot(home, 0, 1);
  // What the island made this round (§6.2 with its island's trait): those crates arrive in gold
  // and the count pops over each stack, the same for every island.
  const produced = me ? producedFor(context.view.rules, me.island, board.round) : null;
  const fresh = minting ? produced : null;
  producing.current = produced !== null && GOODS.some((g) => produced[g] > 0);
  popping.current = produced ? GOODS.flatMap((g, column) => (produced[g] > 0 && context.view.myStock[g] > 0 ? [column] : [])) : [];
  const freshPins: TablePin[] = fresh
    ? GOODS.flatMap((good, column): TablePin[] => {
        const made = fresh[good];
        const shown = context.view.myStock[good] - choice.load[good];
        if (made <= 0 || shown <= 0) return [];
        const [x, , z] = warehouseLocal(column);
        return [
          {
            id: `fresh-${good}`,
            position: aroundHouse(islandPoint(home, [x, shown * (CRATE_SIZE + 0.05) + 0.4, z])),
            node: (
              <span className="mint-chip" title={t('invest.invest.minted', { count: made, good: GOOD_LABELS[good] })} style={{ animationDelay: `${mintChipDelay(column)}ms` }}>
                +{made}
              </span>
            ),
          },
        ];
      })
    : [];

  const cards = picking ? (
      <div ref={phone ? sheet : undefined} className={`inv-cards ${phone ? 'sheet' : ''}`}>
        <button
          type="button"
          className={`inv-card ${choice.build === null && buildDecided ? 'sel' : ''}`}
          title={t('invest.invest.keep')}
          aria-label={t('invest.invest.keep')}
          onClick={() => pickBuild(null)}
        >
          <span className="inv-ic none">
            <CloseIcon />
          </span>
          <b>{t('invest.invest.noBuild')}</b>
        </button>
        {builds.map((b) => (
          <button
            type="button"
            key={b.id}
            className={`inv-card ${b.legal ? '' : 'no'} ${choice.build === b.id ? 'sel' : ''}`}
            data-focus={`build-${b.id}`}
            data-done={choice.build === b.id}
            disabled={!b.legal}
            aria-label={t('invest.material.nameText', { name: BUILDING_LABELS[b.id], text: BUILDING_TEXT[b.id] })}
            onClick={() => pickBuild(b.id)}
          >
            <span className="inv-ic">
              <img src={cardArtUrl({ kind: 'building', id: b.id })} alt="" />
            </span>
            <b>{BUILDING_LABELS[b.id]}</b>
            <span className="inv-cost">
              <IconDisc src={tokenIconUrl('coin')} />
              {b.cash}
              {GOODS.filter((g) => b.goods[g] > 0).map((g) => (
                <span key={g} className="inv-need">
                  <GoodCount good={g} count={b.goods[g]} size="sm" />
                </span>
              ))}
            </span>
            {b.reason && <small className="inv-why">{b.reason}</small>}
            <span className="inv-effect" role="tooltip">
              {BUILDING_TEXT[b.id]}
            </span>
          </button>
        ))}
      </div>
  ) : null;

  // The ship types replace the buildings (rules.ships): then there is no building button.
  const buildPin: TablePin = {
      id: 'build',
      // On the island's front edge as seen on screen, whichever way the island is turned, so it
      // never sits on the warehouse crates (side islands are turned a quarter round).
      position: sideView ? islandPoint(home, [0, 0, BUILD_BUTTON_Z]) : [hx, ISLAND_PLATEAU, hz + PLAYER_ISLAND_RADIUS * 0.62],
      node: (
        <div className="inv-build" ref={buildArea}>
          <button type="button" data-focus="build-open" className={`${choice.build ? 'on' : ''} ${todo.build ? 'todo' : ''}`} title={canBuildAny(options) ? t('invest.invest.builtTitle', { built, max: maxBuilt }) : t('invest.invest.cannotBuildTitle')} onClick={() => setPicking((v) => !v)}>
            {choice.build ? `${BUILDING_LABELS[choice.build]} ↻` : canBuildAny(options) ? t('invest.invest.buildBtn', { built, max: maxBuilt }) : t('invest.invest.cannotBuild')}
          </button>
          {!phone && cards}
        </div>
      ),
  };
  const pins: TablePin[] = [
    ...(typed ? [] : [buildPin]),
    // Each stack says which good it is and how many are still free to load (the crate lids are too
    // small to tell the goods apart from the table camera). The label is part of the stack: a click on
    // it loads a crate like a click on the stack, never opens a tip (the glowing icon invites a click).
    ...GOODS.map((g, column): TablePin => {
      const loadable = canLoad(options, choice, g);
      const label = (
        <>
          <GoodIcon good={g} size="sm" tip={false} />
          {split.left[g]}
        </>
      );
      return {
        id: `stack-${g}`,
        // At the foot of the stack, so the count never covers the icon on the crate lid (a small label on top of it: under the stacks the chosen building's preview rises into that space).
        position: aroundHouse(islandPoint(home, stackTop(column, context.view.myStock[g] - choice.load[g]))),
        hidden: picking || context.view.myStock[g] - choice.load[g] <= 0,
        node: loadable ? (
          <button
            type="button"
            className={`inv-stack good-${g} up ${todo.cargo ? 'todo' : ''}`}
            title={t('invest.cargo.load', { good: GOOD_LABELS[g] })}
            data-crate={g}
            data-loaded={choice.load[g]}
            onClick={() => loadGood(g)}
          >
            {label}
          </button>
        ) : (
          <span className={`inv-stack good-${g} up`} title={GOOD_LABELS[g]}>
            {label}
          </span>
        ),
      };
    }),
    // A clock under each stack, shown even when the stack is empty: how many rounds until the island makes more.
    ...GOODS.map((g, column): TablePin => {
      const [x, , z] = warehouseLocal(column);
      return {
        id: `restock-${g}`,
        // The stack label's own point: the slot drops the clock a few px below it, however close the camera is.
        // The clock stands on top of its stack, above its label.
        position: aroundHouse(islandPoint(home, stackTop(column, context.view.myStock[g] - choice.load[g]))),
        hidden: picking,
        node: (
          <span className="restock-slot up">
            <RestockTag good={g} next={nextProductionRound(context.view.rules, me?.island ?? null, g, board.round)} round={board.round} />
          </span>
        ),
      };
    }),
    {
      id: 'warehouse-note',
      // Under the player's own plate: beside or under the crates it would lie across the building's lot.
      position: underPlate,
      hidden: picking,
      node: (
        <div className="inv-note under" data-focus={`island-${viewer}`}>
          <span className="note-title" title={t('invest.warehouse')}>
            <CrateIcon />
            {t('invest.warehouse')}
          </span>
          {!isHintSeen('load-cargo') && (
            <span className="note-hint" title={t('invest.invest.loadHint')} aria-label={t('invest.invest.loadHint')}>
              <CrateIcon />
              <ArrowIcon />
              <IconDisc src={tokenIconUrl('ship')} />
              {t('invest.invest.loadHintShort')}
            </span>
          )}
          {at('warehouse')}
        </div>
      ),
    },
    {
      id: 'ship-note',
      position: sideView ? [dock.x, DECK_Y + 3, dock.z] : [slot[0] + 5, slot[1], slot[2]],
      hidden: picking,
      node: (
        <div className={`inv-note ${sideView ? 'side-left' : 'side-right'}`} data-focus={`island-${viewer}`}>
          <span className="note-title" title={t('invest.invest.ship')}>
            <IconDisc src={tokenIconUrl('ship')} />
            {typed && (choice.shipType ? t('invest.invest.shipNamed', { ship: SHIP_TYPE_LABELS[choice.shipType] }) : t('invest.ship.none'))}
            {(!typed || choice.shipType) && <>{t('invest.invest.cargoCount', { loaded: summary.loaded, capacity: summary.capacity })}</>}
          </span>
          {dockSkill && choice.shipType && (
            <span className={`inv-skill ${dockSkill.state}`} title={skillText(context.view.rules, choice.shipType)}>
              {SKILL_LABELS[choice.shipType]} {SKILL_STATE[dockSkill.state]}
            </span>
          )}
          {typed && (
            <button type="button" className="inv-swap" data-focus="ship-swap" onClick={() => setPhase('ship')}>
              {t('invest.invest.swap')}
            </button>
          )}
          {raise && (
            <button type="button" className={`inv-raise ${raise.on ? 'sel' : ''}`} data-focus="raise" data-done={raise.on} disabled={!raise.can && !raise.on} aria-pressed={raise.on} title={skillText(context.view.rules, 'gambler')} onClick={raise.onToggle}>
              {raise.on ? t('invest.invest.raised') : t('invest.invest.raise')} ×{context.view.rules.v08.raise.multiplier / 100}
            </button>
          )}
          {raise && !raise.can && !raise.on && raise.why && <span className="note-hint">{raise.why}</span>}
          {raise?.on && <RaiseDice curve={shipOptions.find((c) => c.id === 'gambler')?.curve ?? []} />}
          {summary.loaded > 0 && !isHintSeen('unload-cargo') && (
            <span className="note-hint" title={t('invest.invest.unloadHint')} aria-label={t('invest.invest.unloadHint')}>
              <IconDisc src={tokenIconUrl('ship')} />
              <ArrowIcon />
              <CrateIcon />
              {t('invest.invest.unloadHintShort')}
            </span>
          )}
          {unloaded && <span className="note-hint">{unloaded}</span>}
          {at('ship')}
        </div>
      ),
    },
    // Last, so the "+n" bubble paints in front of the stack labels and clocks it rises over.
    ...freshPins,
  ];

  // The building's close-up: everything round the building is dimmed and blurred (a ring that follows the building on
  // screen), and the way back to the ship stands under the building, from the moment its preview is on the table.
  const lotPins: TablePin[] =
    typed && materials.length > 0
      ? [
          { id: 'lot-focus', position: islandPoint(home, [FACILITY_LOT[0], LOT_FOCUS_HEIGHT, FACILITY_LOT[2]]), node: <span className={`lot-focus ${lotLook ? 'on' : ''}`} aria-hidden="true" /> },
          {
            id: 'lot-back',
            position: islandPoint(home, [FACILITY_LOT[0] + LOT_BACK_REACH[0], 0, FACILITY_LOT[2] + LOT_BACK_REACH[1]]),
            hidden: !lotLook,
            drop: true,
            dropWide: true,
            node: (
              // Keyed by the look, so it pops in each time the camera goes to the lot.
              <button type="button" key={String(lotLook)} className="lot-back" data-focus="lot-back" onClick={() => look(false)}>
                <IconDisc src={tokenIconUrl('ship')} />
                {t('invest.invest.backToShip')}
              </button>
            ),
          },
        ]
      : [];

  // What a submit seals: kept on the bar under the seal while the others decide.
  const chipsOf = (editable: boolean) => (
    <span className="bar-chips">
      {!typed && (
        <span className="chip" title={t('invest.invest.building')}>
          <HouseIcon /> {choice.build ? `${BUILDING_LABELS[choice.build]} −${summary.buildCash}` : t('invest.invest.noBuild')}
        </span>
      )}
      {choice.material && (
        <span className="chip" title={t('invest.invest.materialAction')}>
          <HouseIcon /> {choice.material.kind === 'build' ? t('invest.material.buildPicked', { name: FACILITY_LABELS[choice.material.building] }) : t('invest.invest.openSkill', { ship: SHIP_TYPE_LABELS[choice.material.ship], skill: SKILL_LABELS[choice.material.ship] })}
          {editable && (
            <button type="button" className="chip-x" aria-label={t('invest.invest.cancelMaterial')} onClick={() => pickMaterial(null)}>
              <CloseIcon />
            </button>
          )}
        </span>
      )}
      {sent.raise === true && (
        <span className="chip" title={t('invest.invest.raiseDeclared')}>
          <IconDisc src={tokenIconUrl('coin')} /> {t('invest.invest.raised')} ×{context.view.rules.v08.raise.multiplier / 100}
        </span>
      )}
      <span className="chip" title={t('invest.invest.sail')}>
        <IconDisc src={tokenIconUrl('ship')} /> {summary.sails ? `${choice.shipType ? `${SHIP_TYPE_LABELS[choice.shipType]} ` : ''}${summary.loaded}/${summary.capacity} −${summary.shipCost}` : t('invest.ship.none')}
      </span>
      <span className="chip cash" title={t('invest.invest.cash')}>
        <IconDisc src={tokenIconUrl('coin')} />
        <Flow from={summary.cashBefore} to={<b>{summary.cashAfter}</b>} />
      </span>
    </span>
  );
  const chips = chipsOf(true);
  const warehouse = (
    <Warehouse
      angle={home}
      stock={context.view.myStock}
      forBuild={split.forBuild}
      onShip={choice.load}
      canLoad={(g: GoodId) => canLoad(options, choice, g)}
      glow={todo.cargo && !shipPhase}
      fresh={fresh}
      onLoad={loadGood}
    />
  );
  // While the ship is picked the deck is bare: the crates come on once the loading starts.
  const cargo = (
    <ShipCargo
      angle={home}
      load={shipPhase ? NO_LOAD : choice.load}
      capacity={shipPhase ? 0 : summary.capacity}
      onUnload={(g) => {
        markHintSeen('unload-cargo');
        setUnloaded(null);
        setChoice((c) => unloadOne(c, g));
      }}
    />
  );
  const cargoHand = (
    <CargoHand
      cards={cargoCards(context, options, choice, board.round, fresh)}
      todo={todo.cargo}
      onLoad={loadGood}
      onUnload={(g) => {
        markHintSeen('unload-cargo');
        setUnloaded(null);
        setChoice((c) => unloadOne(c, g));
      }}
    />
  );
  const shipPicked: ShipPick = shipDecided ? (choice.shipType ?? 'none') : null;
  // The ship on the dock (hovered or picked), so the side shot frames a taller one from further back.
  const dockPick = peekShip ?? shipPicked;
  const shownShip = showing ? works.ship : typed && dockPick && dockPick !== 'none' ? (dockPick as ShipTypeId) : undefined;
  // The works stand round their own ship only; back at the dock after their show, they simply stand open.
  dockType.current = shownShip;
  const shownWorks = works && shownShip === works.ship ? works : null;
  const shipInfo = <ShipInfo skills={skills} onSkill={toggleSkill} cards={shipOptions} shown={peekShip ?? shipPicked} effect={shipFx} revealed={revealed} fresh={freshShip} layout={phone ? 'strip' : 'side'} arrival={arrival} />;
  const shipHand = <ShipHand skills={skills} cards={shipOptions} picked={shipPicked} todo={!shipDecided} effect={shipFx} revealed={revealed} fresh={freshShip} onPick={pickShip} onPeek={setPeekShip} arrival={arrival} />;
  return {
    // Ship bays: the ship's note is the only label; the stacks, clocks and warehouse note are on the cargo cards.
    pins: shipPhase ? lotPins : typed ? [...pins.filter((p) => p.id === 'ship-note'), ...lotPins] : pins,
    camera,
    ...(typed ? { ownShip: true } : {}),
    ...(shownWorks ? { ownWorks: shownWorks } : {}),
    ...(shownShip ? { ownShipType: shownShip } : {}),
    ...(shipPhase ? { bareShot: true } : {}),
    ...(sideView ? { sideShot: true } : {}),
    ...(sideView ? { cameraRig: (safe: SafeArea) => <ShipSideCamera angle={home} shot="ship" lot={lotLook} lotLeft={phone ? 0 : MATERIAL_PANEL_ROOM} {...(shownShip ? { ship: shownShip } : {})} safe={phone ? safe : { ...safe, right: Math.max(safe.right, shipPhase ? SHIP_INFO_ROOM : RANK_RAIL_ROOM) }} /> } : {}),
    ...(phone ? { rivalsFolded: true } : { closeShot: true }),
    scene: (
      <>
        {typed ? (
          <>
            <group position={[dock.x, DECK_Y, dock.z]} scale={scale}>
              <group position={[-dock.x, -DECK_Y, -dock.z]}>{cargo}</group>
            </group>
          </>
        ) : (
          <>
            {warehouse}
            {cargo}
          </>
        )}
        {choice.material?.kind === 'build' && (
          <Suspense fallback={null}>
            <Facility key={choice.material.building} fresh angle={home} building={choice.material.building} color={seats[laneOf(viewer)]!.color} />
          </Suspense>
        )}
        {typed && materials.length > 0 && <LotHaze at={islandPoint(home, [FACILITY_LOT[0], LOT_FOCUS_HEIGHT, FACILITY_LOT[2]])} on={lotLook} />}
        {choice.build && !shipPhase && <BuildingPreview angle={home} building={choice.build} color={seats[laneOf(viewer)]!.color} />}
      </>
    ),
    // On a wide screen the info card stands beside the ship (the overlay) and the hand is alone at the bottom; on a phone the strip stays above the hand.
    // At the building's close-up nothing is loaded or picked: the hand is put away until the camera is back at the ship.
    ...(lotLook ? {} : shipPhase ? { dock: phone ? <>{shipInfo}{shipHand}</> : shipHand } : typed ? { dock: cargoHand } : {}),
    bar: shipPhase ? (
      <>
        {chips}
        <button type="button" className="primary" disabled={!shipDecided} data-focus="ship-next" onClick={() => setPhase('cargo')}>
          {choice.shipType ? t('invest.invest.toCargo') : t('invest.invest.continue')}
        </button>
      </>
    ) : (
      <>
        {chips}
        <SealSubmit disabled={!action} glow={todoReminders(todo).length === 0} onClick={submit} />
        <LockHint icon={<InfoIcon />} text={typed ? t('invest.invest.lockTyped') : t('invest.invest.lockBuild')} />
      </>
    ),
    sealedChips: chipsOf(false),
    overlay: (
      <>
        {phone && cards}
        {!shipPhase && materialPanelFor(false)}
        {/* While the ship is picked: the warehouse, and under it the building that stands or the ones that can be raised (to read). */}
        {shipPhase && materials.length > 0 && (
          <div className="side-stack">
            <StockPanel stock={context.view.myStock} spend={spend} swept={sweptAtRoundEnd(context.view, split.left)} />
            {materialPanelFor(true)}
          </div>
        )}
        {wave.playing && shipPhase && <ShipArrival onDone={wave.done} />}
        {arrival.playing && shipPhase && <ArrivalTitle round={board.round} text={t('invest.invest.arrival')} delay={STEP_ARRIVAL.titleDelay} dealDelay={STEP_ARRIVAL.dealDelay} />}
        {shipPhase && !phone && shipInfo}
        {reminding && (
          <ReminderDialog
            title={t('invest.invest.reminderTitle')}
            lines={reminding}
            onBack={goBack}
            onConfirm={(skipNext) => {
              if (skipNext) setReminderSkipped('invest-unfinished', true);
              send();
            }}
          />
        )}
      </>
    ),
  };
}
