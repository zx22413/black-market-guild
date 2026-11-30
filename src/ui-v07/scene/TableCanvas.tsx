import { Canvas, useFrame, useThree, type ThreeEvent } from '@react-three/fiber';
import { createPortal } from 'react-dom';
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react';
import { Vector3 } from 'three';
import type { TideKind } from '../../v07/game';
import { PLAIN_TIDE_WATER, TIDE_OMEN, TIDE_WATER, tideLook } from './tideLook';
import { TideOmen } from './TideOmen';
import { DockWorks } from './ships/DockWorks';
import type { WorksMode } from './ships/dockWorksShow';
import type { IslandId, PlayerId, ShipId, ShipTypeId, V08BuildingId, VoyageEventId } from '../../v07/game';
import { Facility } from './Facility';
import type { FitPoint, SafeArea } from '../../ui/scene/CameraRig';
import { Clouds } from '../../ui/scene/Clouds';
import { GoldRush } from '../../ui/scene/GoldRush';
import type { MarketShow } from '../../ui/scene/MarketIsland';
import { backdropTop, islandAnnex, islandBaseFoam, islandBaseShores } from './islandScenery';
import { islandFoam, islandShorelines, playerIslandHeading, playerIslandSeed } from '../../ui/scene/islandShape';
import { PLAYER_ISLAND_RADIUS, TARGET_ISLAND_RADIUS, seatAngles, seatPosition, type Vec3 } from '../../ui/scene/layout';
import { Night } from '../../ui/scene/Night';
import { Routes } from '../../ui/scene/Routes';
import { Sea } from '../../ui/scene/Sea';
import { SeaFog } from '../../ui/scene/SeaFog';
import { VoyageShip, lanePose } from '../../ui/scene/Ships';
import { berthsOf } from './berth';
import { SeaPassage } from './SeaPassage';
import { ShipModel } from './ships/ShipModel';
import { MarketPiece, SeatIsland, TableWarmup } from './StillParts';
import { SkillWarmup } from './SkillWarmup';
import { FacilityWarmup } from './FacilityWarmup';
import { preloadTableModels } from './preloadModels';

/** Where along its lane a ship rests (same as LANE_T in src/ui/scene/Ships.tsx). */
const LANE_POINT: Readonly<Record<ShipState, number>> = { docked: 0, atSea: 0.3, sailing: 0.5, sunk: 0.5, arrived: 0.86 };
import { CrestSpray, ShoreSpray } from '../../ui/scene/Spray';
import { Storm } from '../../ui/scene/Storm';
import { soundEngine } from '../audio/soundEngine';
import { PerfProbe } from '../perf/PerfProbe';
import { AdaptiveDpr, FrameLimiter, framesCapped, useTableDpr } from '../perf/tableDpr';
import { SwellProvider } from '../../ui/scene/SwellContext';
import type { SceneShip, ShipState } from '../../ui/scene/tableModel';
import { WEATHER, fillOf } from '../../ui/scene/weather';
import { WeatherFog } from '../../ui/scene/WeatherFog';
import { Wind } from '../../ui/scene/Wind';
import { FocusCamera } from './FocusCamera';
import { IslandPulse } from './IslandPulse';
import '../beats/beat.css';
import '../skin/layers.css';
import { around, clampPin } from './focusMath';
import type { BeatSeat } from './beatStage';

// The V0.7 table on top of the V0.6 scene pieces (sea, weather, islands, lanes, ships), shared by
// every 3D moment: the ship beat, the investment on your island, and later the rest. Callers add
// their own 3D props as children and their own DOM labels as pins.

/** Grass plateau height of a guild island (same as PLATEAU in src/ui/scene/Islands.tsx). */
export const ISLAND_PLATEAU = 2.6;

export interface TableShip {
  readonly id: ShipId;
  readonly owner: PlayerId;
  readonly state: ShipState;
  /** The ship type, public once it is launched (§4); drawn as that type's model. */
  readonly type?: ShipTypeId;
  /** Can be clicked right now (a role target); shows a ring. */
  readonly selectable?: boolean;
  /** Picked but not yet submitted: bold ring. */
  readonly chosen?: boolean;
}

/** A model on the table that explains itself on hover or click: a ship, or the building on a seat's island. */
export type ModelTarget = { readonly kind: 'ship'; readonly id: ShipId } | { readonly kind: 'facility'; readonly seat: PlayerId };

/** A DOM label kept over a point of the table. */
export interface TablePin {
  readonly id: string;
  readonly position: Vec3;
  readonly node: ReactNode;
  readonly hidden?: boolean;
  /** Keep the whole label on screen, pushed in from an edge it would run past (a wide card such as the market's). */
  readonly clamp?: boolean;
  /** On a phone-wide screen hang the label below its point instead of above it, off the model it stands before (a plate on the island's front rim). */
  readonly drop?: boolean;
  /** Hang a `drop` label below its point on a wide screen too (a plate on the island's front rim, which the label would cover). */
  readonly dropWide?: boolean;
  /** Ease toward the position instead of jumping, for a label that follows something that glides (a pushed ship). */
  readonly glide?: boolean;
  /** Screen pixels the label is moved down from its point (negative: up), to stack labels that share a point. */
  readonly lift?: number;
  /** Screen pixels the label is moved right (negative: left), to set labels that share a point side by side. */
  readonly slide?: number;
}


export interface TableCanvasProps {
  readonly seats: readonly BeatSeat[];
  readonly weather: VoyageEventId | null;
  readonly ships: readonly TableShip[];
  /** Replaces the framing camera (FocusCamera) with another rig, e.g. the main menu's orbit. */
  readonly camera?: ReactNode;
  /** What the camera frames (see FocusCamera); `safe` keeps it clear of the HUD. */
  readonly cameraPoints: readonly FitPoint[];
  readonly safe: SafeArea;
  /** Islands with a breathing ring (the ones the moment is about). */
  readonly ringed?: ReadonlySet<PlayerId>;
  /** Wraps a ship, e.g. to shake it when it is hit. */
  readonly wrapShip?: (id: ShipId, ship: ReactNode) => ReactNode;
  readonly pins: readonly TablePin[];
  /** Extra 3D props, rendered with the table (inside the swell and the loading boundary). */
  readonly children?: ReactNode;
  /** Called once models are loaded and shaders compiled. */
  readonly onReady: () => void;
  /**
   * A table a match is played on (the default) loads every model a match can show and compiles the effects, the
   * weather, the ships and the buildings before it reports ready. false: only what this table shows (the main menu's,
   * which would otherwise wait on all of that for nothing: a match gets a canvas of its own and compiles again).
   */
  readonly matchReady?: boolean;
  readonly onClick?: () => void;
  readonly onSelectShip?: (id: ShipId) => void;
  /** What a ship or building explains when the pointer rests on it (click keeps it open); null: nothing to say. */
  readonly modelTip?: (target: ModelTarget) => { readonly title: ReactNode; readonly text: ReactNode } | null;
  /** A click on another player's island (its owner), for a close-up of it. */
  readonly onSelectIsland?: (id: PlayerId) => void;
  /** Darken the 3D table a little; DOM labels on top keep their own brightness. */
  readonly dim?: boolean;
  /**
   * V0.8 prototype: the dock works round a docked ship whose skill is being opened (ships/DockWorks.tsx). `key` names
   * one run of the show; `skill`: the ship has the skill once the yard has changed it (false when the pick is taken back).
   * Until then the ship is drawn without it, whatever `skills` says.
   */
  readonly works?: ReadonlyMap<ShipId, { readonly mode: WorksMode; readonly key: string; readonly skill: boolean; readonly rate?: number }>;
  /** V0.8 prototype: the dark tide in season; the sea and the sky turn toward its water (tideLook.ts). */
  readonly tide?: TideKind | null;
  /**
   * V0.8 prototype: the 暗潮將至 round: the sea begins to turn toward `tide` (less than in season; not at all without a
   * tide kind) and dark water stands high round the guild islands, along their own waterlines (TideOmen.tsx).
   */
  readonly tideRising?: boolean;
  /** Islands that just counted: each hops with a glowing shore ring (a new key replays it). */
  readonly pulses?: ReadonlyMap<PlayerId, { readonly key: string; readonly tone: 'gain' | 'loss' }>;
  /** Islands whose night lights (fires, lighthouse beams) are on whatever the weather, e.g. the menu's tutorial stop. */
  readonly litSeats?: ReadonlySet<PlayerId>;
  /** V0.8 prototype (not rules): the building each seat has raised with materials, drawn on its island. */
  readonly facilities?: Readonly<Record<PlayerId, V08BuildingId | null>>;
  /** V0.8 prototype: a new key makes that seat's building hop once (it just did its work). */
  readonly facilityPulses?: ReadonlyMap<PlayerId, string>;
  /** V0.8 prototype: the ship types each seat has opened the skill of; such a ship wears its upgraded build. */
  readonly skills?: Readonly<Record<PlayerId, readonly ShipTypeId[]>>;
  /** V0.8 prototype: a new key makes what the skill built on that ship flash and hop (the skill just went off). */
  readonly skillPulses?: ReadonlyMap<ShipId, string>;
  /** V0.8 prototype: ship skills can be opened this match, so their models and the dock works are warmed in the background (SkillWarmup). */
  readonly warmSkills?: boolean;
  /** What the market island shows (`marketShow`); without it the market stands open at its opening prices. */
  readonly market?: MarketShow;
}

export function useTableLayout(seats: readonly BeatSeat[]) {
  const angles = useMemo(() => seatAngles(seats.length), [seats.length]);
  // Stable between renders (memoized work downstream depends on it).
  const order = seats.map((s) => s.id).join('|');
  const laneOf = useCallback((id: PlayerId) => Math.max(0, order.split('|').indexOf(id)), [order]);
  return { angles, laneOf };
}

/** Every island rim, and the top of each chosen island's backdrop: the whole table in view. */
/** `framePlates`: frame the plates under the islands even on a wide screen (a table whose nearest seat is no one's own, so its plate shows the warehouse too). */
export function overviewPoints(angles: readonly number[], islands: readonly (IslandId | null)[] = [], framePlates = false): FitPoint[] {
  const tops = angles.flatMap((a, i): FitPoint[] => {
    const top = backdropTop(islands[i] ?? null, playerIslandHeading(a));
    return top ? [{ position: islandPoint(a, top) }] : [];
  });
  // On a phone the plates hang under their islands (a plate's height is roughly 3 units of table), so the lowest one is framed too.
  const plates = framePlates || (typeof window !== 'undefined' && window.innerWidth <= PHONE_WIDTH) ? angles.map((a): FitPoint => ({ position: [platePosition(a)[0], 0, platePosition(a)[2] + PLATE_DROP] })) : [];
  return [...around([0, 0, 0], TARGET_ISLAND_RADIUS), ...angles.flatMap((a) => around(seatPosition(a), PLAYER_ISLAND_RADIUS + 1.5)), ...tops, ...plates];
}

/**
 * The far island (behind the harbor) has its dock on its front side, right where a plate in front
 * would hang, so its plate goes to its left instead.
 */
export function isFarSeat(angle: number): boolean {
  const [x, , z] = seatPosition(angle);
  return z < 0 && Math.abs(x) <= Math.abs(z);
}

/** Where a seat's name plate hangs: on the sea in front of the island (left of the far island). */
export function platePosition(angle: number): Vec3 {
  const [x, , z] = seatPosition(angle);
  return isFarSeat(angle) ? [x - PLAYER_ISLAND_RADIUS - 1, 1, z] : [x, 1, z + PLAYER_ISLAND_RADIUS + 1];
}

/**
 * Where a ship's tag goes: beside the ship, across its lane, on the side away from the camera
 * (or to the right when the lane runs straight up the screen), so it never sits on the island's
 * name plate, which hangs between the island and the camera.
 */
export function besideShip(angle: number, state: ShipState, reach = 7, height = 2): Vec3 {
  const a = lanePose(angle, LANE_POINT[state], reach).position;
  const b = lanePose(angle, LANE_POINT[state], -reach).position;
  const pick = Math.abs(a.z - b.z) < 1 ? (a.x > b.x ? a : b) : a.z < b.z ? a : b;
  return [pick.x, height, pick.z];
}

/** A point given in island space (+z toward the dock, y from the plateau) in table space. */
export function islandPoint(angle: number, local: Vec3): Vec3 {
  const [hx, , hz] = seatPosition(angle);
  const h = playerIslandHeading(angle);
  const [x, y, z] = local;
  return [hx + x * Math.cos(h) + z * Math.sin(h), ISLAND_PLATEAU + y, hz - x * Math.sin(h) + z * Math.cos(h)];
}

/** The CSS breakpoint of the phone layout (hudPhone.css). */
const PHONE_WIDTH = 640;
/** How far under its anchor a plate hung below an island reaches, in table units. */
const PLATE_DROP = 3;
/** A side note's gap from its point (the CSS translate) and its room from the screen edge, in px. */
const SIDE_GAP = 10;
const SIDE_MARGIN = 8;

function PinTracker({ pins, elements }: { readonly pins: readonly TablePin[]; readonly elements: RefObject<Map<string, HTMLElement>> }) {
  const camera = useThree((s) => s.camera);
  const { width, height } = useThree((s) => s.size);
  const v = useMemo(() => new Vector3(), []);
  const eased = useRef(new Map<string, [number, number]>());
  useFrame((_, delta) => {
    for (const pin of pins) {
      const el = elements.current.get(pin.id);
      if (!el) continue;
      v.set(...pin.position).project(camera);
      let x = ((v.x + 1) / 2) * width;
      let y = ((1 - v.y) / 2) * height;
      if (pin.glide) {
        const was = eased.current.get(pin.id);
        const k = 1 - Math.exp(-delta * 6);
        if (was) [x, y] = [was[0] + (x - was[0]) * k, was[1] + (y - was[1]) * k];
        eased.current.set(pin.id, [x, y]);
      }
      const box = pin.clamp ? (el.firstElementChild as HTMLElement | null) : null;
      const below = pin.drop === true && (pin.dropWide === true || width <= PHONE_WIDTH);
      el.classList.toggle('below', below);
      if (box && below) {
        // Hung below its point, the label's bottom edge is a height further down: clamp that edge, then lift back to the top.
        const [cx, bottom] = clampPin(x, y + box.offsetHeight, box.offsetWidth, box.offsetHeight, width, height);
        [x, y] = [cx, bottom - box.offsetHeight];
      } else if (box) [x, y] = clampPin(x, y, box.offsetWidth, box.offsetHeight, width, height);
      // A note hung beside its point (inv-note side-left / side-right) is pushed in from the screen edge it would run past.
      const side = el.firstElementChild as HTMLElement | null;
      if (side?.classList.contains('plate-left')) {
        // The far island's plate hangs to the left of its point (right edge at the point, centred on it); if that is off screen
        // (a close-up of one island), it waits at the screen's edge just under the HUD instead of vanishing.
        const top = Number.parseFloat(document.documentElement.style.getPropertyValue('--hud-top')) || 0;
        const [w, h] = [side.offsetWidth, side.offsetHeight];
        const inside = (at: number, low: number, high: number) => Math.min(high, Math.max(low, at));
        x = inside(x - w, SIDE_MARGIN, width - SIDE_MARGIN - w) + w;
        y = inside(y, top + SIDE_MARGIN + h / 2, height - SIDE_MARGIN - h / 2);
      }
      if (side?.classList.contains('side-left')) x += Math.max(0, SIDE_MARGIN - (x - SIDE_GAP - side.offsetWidth));
      else if (side?.classList.contains('side-right')) x -= Math.max(0, x + SIDE_GAP + side.offsetWidth - (width - SIDE_MARGIN));
      el.style.transform = `translate(${x + (pin.slide ?? 0)}px, ${y + (pin.lift ?? 0)}px)`;
    }
  });
  return null;
}

function asSceneShip(ship: TableShip, lane: number, berth: number): SceneShip {
  return { id: ship.id, kind: 'solo', owners: [ship.owner], lane, state: ship.state, berth, roles: [], rerolled: false, smuggled: 0, caughtSmugglers: [], modifier: null };
}


/** Each bolt of the storm over open sea lands with a close thunderclap. */
const strikeThunder = () => soundEngine.playSfx('storm-bolt');

/** How rough the weather is for the sails (ShipModel's `gale`): a tailwind fills them harder, a storm whips them. */
function sailGale(weather: VoyageEventId | null): number {
  return weather === 'storm' ? 1 : weather === 'tailwind' ? 0.6 : 0;
}

export function TableCanvas({ seats, weather, ships, camera, cameraPoints, safe, ringed, wrapShip, pins, children, onReady, onClick, onSelectShip, modelTip, onSelectIsland, dim = false, tide = null, tideRising = false, works, pulses, market, litSeats, facilities, facilityPulses, skills, skillPulses, warmSkills = false, matchReady = true }: TableCanvasProps) {
  useEffect(() => {
    if (matchReady) preloadTableModels('now');
  }, [matchReady]);
  // Buildings already standing when the table appears are simply there; one raised later comes down on screen.
  const [standing] = useState(() => new Set(Object.entries(facilities ?? {}).flatMap(([id, b]) => (b ? [id] : []))));
  // The runs of the dock works whose yard has changed its ship already (the ship swaps inside the dust).
  const [changed, setChanged] = useState<ReadonlySet<string>>(() => new Set());
  const shipSkill = (ship: TableShip): boolean => {
    const w = works?.get(ship.id);
    if (!w) return skills?.[ship.owner]?.includes(ship.type ?? 'standard') ?? false;
    return w.skill && (w.mode === 'strike' || w.mode === 'open' || changed.has(w.key));
  };
  const look = useMemo(() => tideLook(WEATHER[weather ?? 'clear'], tide, tideRising ? TIDE_OMEN : 1), [weather, tide, tideRising]);
  const { angles, laneOf } = useTableLayout(seats);
  const islandKey = seats.map((s) => s.island ?? '').join('|');
  /** Changes whenever the table's lights may have: the background warm-ups compile again under the new ones. */
  const lightKey = `${weather ?? ''}|${islandKey}|${[...(litSeats ?? [])].join(',')}`;
  const shores = useMemo(
    () =>
      islandShorelines(
        angles,
        seats.map((s, i) => islandAnnex(s.island, playerIslandHeading(angles[i]!))),
        seats.map((s, i) => islandBaseShores(s.island, playerIslandHeading(angles[i]!))),
      ),
    // Seats are a fresh array each render; the shores only change with the seats' islands.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [angles, islandKey],
  );
  const foam = useMemo(
    () =>
      islandFoam(
        angles,
        seats.map((s, i) => islandAnnex(s.island, playerIslandHeading(angles[i]!))),
        seats.map((s, i) => islandBaseFoam(s.island, playerIslandHeading(angles[i]!))),
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [angles, islandKey],
  );
  const labels = useRef(new Map<string, HTMLElement>());
  const pin = (id: string) => (el: HTMLElement | null) => {
    if (el) labels.current.set(id, el);
    else labels.current.delete(id);
  };
  const [ready, setReady] = useState(false);
  const dpr = useTableDpr();
  const berths = berthsOf(ships);

  // A ship or building explains itself where the pointer rests on it; a click keeps the explanation until the next click anywhere.
  const [tip, setTip] = useState<{ readonly key: string; readonly x: number; readonly y: number; readonly pinned: boolean; readonly title: ReactNode; readonly text: ReactNode } | null>(null);
  const modelClicked = useRef<'tip' | 'island' | false>(false);
  const tipEvents = (target: ModelTarget) => {
    const key = target.kind === 'ship' ? `ship-${target.id}` : `facility-${target.seat}`;
    const at = (e: ThreeEvent<PointerEvent | MouseEvent>) => ({ x: e.nativeEvent.clientX, y: e.nativeEvent.clientY });
    return {
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        const said = modelTip?.(target);
        if (!said) return;
        e.stopPropagation();
        document.body.style.cursor = 'help';
        setTip((t) => (t?.pinned ? t : { key, ...at(e), pinned: false, ...said }));
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => setTip((t) => (t && !t.pinned && t.key === key ? { ...t, ...at(e) } : t)),
      onPointerOut: () => {
        document.body.style.cursor = '';
        setTip((t) => (t && !t.pinned && t.key === key ? null : t));
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        const said = modelTip?.(target);
        if (!said) return;
        e.stopPropagation();
        modelClicked.current = 'tip';
        setTip((t) => (t?.pinned && t.key === key ? null : { key, ...at(e), pinned: true, ...said }));
      },
    };
  };
  const clickedIsland = (id: PlayerId) => (e: ThreeEvent<MouseEvent>) => {
    if (!onSelectIsland) return;
    e.stopPropagation();
    modelClicked.current = 'island';
    onSelectIsland(id);
  };
  const islandCursor = (on: boolean) => () => {
    if (onSelectIsland) document.body.style.cursor = on ? 'zoom-in' : '';
  };

  return (
    <div
      className={`beat3d ${dim ? 'dim' : ''}`}
      onClick={() => {
        // A click on a model has just opened (or closed) its tip; any other click closes it.
        const modelHit = modelClicked.current;
        modelClicked.current = false;
        if (!modelHit) setTip(null);
        if (modelHit !== 'island') onClick?.();
      }}
    >
      <Canvas shadows dpr={dpr} frameloop={framesCapped ? 'never' : 'always'} camera={{ position: [0, 82, 60], fov: 38, near: 2 }} onCreated={() => setReady(true)}>
        {camera ?? <FocusCamera points={cameraPoints} safe={safe} />}
        <color attach="background" args={[look.sky]} />
        <WeatherFog color={look.sky} near={look.fogNear} far={look.fogFar} />
        <ambientLight intensity={look.ambient} />
        <hemisphereLight args={[fillOf(look).sky, fillOf(look).ground, fillOf(look).intensity]} />
        <directionalLight
          position={[-40, 60, 30]}
          intensity={look.sun}
          color={look.sunColor}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-80}
          shadow-camera-right={80}
          shadow-camera-top={80}
          shadow-camera-bottom={-80}
          // Without a bias, flat floors shadow themselves in fine stripes (shadow acne) that flicker along their edges as the camera moves.
          shadow-bias={-0.0004}
          shadow-normalBias={0.04}
        />
        <SwellProvider target={look.swell}>
          <Suspense fallback={null}>
            <Sea color={look.sea} shores={shores} foam={foam} vignette={look.vignette ?? 0} lines={look.seaLines ?? 0} glow={look.seaGlow ?? 0} />
            <ShoreSpray shores={shores} />
            <CrestSpray shores={shores} />
            {/* The guild islands' waterlines: everything after the market's. */}
            {tideRising && <TideOmen shores={shores.slice(1)} water={tide ? TIDE_WATER[tide] : PLAIN_TIDE_WATER} />}
            {(look.clouds ?? 0) > 0 && <Clouds amount={look.clouds ?? 0} />}
            {weather === 'storm' && <Storm seatAngles={angles} onStrike={strikeThunder} />}
            {weather === 'tailwind' && <Wind />}
            {weather === 'sea-fog' && <SeaFog />}
            {weather === 'moonless-night' && <Night seatAngles={angles} />}
            {weather === 'black-market-rush' && <GoldRush />}
            <Routes angles={angles} colors={seats.map((s) => s.color)} berths={seats.map((seat) => ships.filter((s) => s.owner === seat.id).map((s) => berths.get(s.id) ?? 0))} />
            <MarketPiece seatAngles={angles} night={weather === 'moonless-night'} {...(market ? { show: market } : {})} />
            {seats.map((seat, i) => (
              <IslandPulse key={seat.id} angle={angles[i]!} pulseKey={pulses?.get(seat.id)?.key ?? null} tone={pulses?.get(seat.id)?.tone ?? 'gain'}>
                <group
                  {...(onSelectIsland && !seat.isViewer ? { onClick: clickedIsland(seat.id), onPointerOver: islandCursor(true), onPointerOut: islandCursor(false) } : {})}
                >
                <SeatIsland
                  island={seat.island}
                  heading={playerIslandHeading(angles[i]!)}
                  lit={weather === 'moonless-night' || (litSeats?.has(seat.id) ?? false)}
                  assets={seat.buildings}
                  color={seat.color}
                  angle={angles[i]!}
                  seed={playerIslandSeed(i)}
                  selectable={ringed?.has(seat.id) ?? false}
                />
                </group>
                {/* Its own boundary: the model loading must not blank the whole table when the first building goes up. */}
                {facilities?.[seat.id] && (
                  <Suspense fallback={null}>
                    <group {...tipEvents({ kind: 'facility', seat: seat.id })}>
                    <Facility angle={angles[i]!} building={facilities[seat.id]!} color={seat.color} fresh={!standing.has(seat.id)} pulseKey={facilityPulses?.get(seat.id) ?? null} />
                    </group>
                  </Suspense>
                )}
              </IslandPulse>
            ))}
            {ships.map((ship) => {
              const lane = laneOf(ship.owner);
              const body = (
                <VoyageShip
                  ship={asSceneShip(ship, lane, berths.get(ship.id) ?? 0)}
                  angle={angles[lane]!}
                  selectable={ship.selectable ?? false}
                  chosen={ship.chosen ?? false}
                  lantern={weather === 'moonless-night'}
                  onSelect={() => onSelectShip?.(ship.id)}
                  model={<ShipModel type={ship.type ?? 'standard'} color={seats[lane]?.color ?? '#fcf4e2'} night={weather === 'moonless-night'} underway={ship.state === 'sailing' || ship.state === 'atSea'} gale={sailGale(weather)} murk={weather === 'storm' || weather === 'sea-fog'} skill={shipSkill(ship)} skillPulseKey={skillPulses?.get(ship.id) ?? null} />}
                />
              );
              return (
                <group key={ship.id} {...tipEvents({ kind: 'ship', id: ship.id })}>
                  {wrapShip ? wrapShip(ship.id, body) : body}
                </group>
              );
            })}
            {ships.map((ship) => (
              <SeaPassage key={`passage-${ship.id}`} angle={angles[laneOf(ship.owner)]!} color={seats[laneOf(ship.owner)]?.color ?? '#fcf4e2'} state={ship.state} berth={berths.get(ship.id) ?? 0} />
            ))}
            {ships.map((ship) => {
              const w = works?.get(ship.id);
              if (!w) return null;
              // Its own Suspense: loading the works must not blank the table.
              return (
                <Suspense key={`works-${ship.id}-${w.key}`} fallback={null}>
                  <DockWorks angle={angles[laneOf(ship.owner)]!} berth={berths.get(ship.id) ?? 0} type={ship.type ?? 'standard'} color={seats[laneOf(ship.owner)]?.color ?? '#fcf4e2'} mode={w.mode} {...(w.rate === undefined ? {} : { rate: w.rate })} onSwap={() => setChanged((c) => (c.has(w.key) ? c : new Set([...c, w.key])))} />
                </Suspense>
              );
            })}
            {children}
            <TableWarmup seatAngles={angles} onDone={onReady} full={matchReady} />
            {/* Its own boundary: the skills' models load after the table is up and never hold it back. */}
            {warmSkills && (
              <Suspense fallback={null}>
                <SkillWarmup lightKey={lightKey} />
              </Suspense>
            )}
            {/* The same for the buildings a match can raise: no table shows one before someone has the materials. */}
            {matchReady && (
              <Suspense fallback={null}>
                <FacilityWarmup lightKey={lightKey} />
              </Suspense>
            )}
          </Suspense>
        </SwellProvider>
        <PinTracker pins={pins} elements={labels} />
        <PerfProbe />
        <AdaptiveDpr />
        {framesCapped && <FrameLimiter />}
      </Canvas>
      {tip &&
        createPortal(
          <span className="info-tip model-tip" role="tooltip" style={{ left: Math.min(tip.x + 14, window.innerWidth - 296), top: Math.max(8, tip.y - 12), transform: tip.y > window.innerHeight * 0.6 ? 'translateY(-100%)' : 'none' }}>
            <b>{tip.title}</b>
            <span>{tip.text}</span>
          </span>,
          document.body,
        )}
      {ready && (
        <div className="beat3d-labels">
          {pins.map((p) => (
            <div key={p.id} ref={pin(p.id)} className={`beat3d-pin ${p.hidden ? 'hidden' : ''}`}>
              {p.node}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
