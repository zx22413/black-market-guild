import { Line } from '@react-three/drei';
import { labels, t } from '../../i18n';
import { ROLE_LABELS } from '../labels';
import { CrateDrop, dropLanding } from './CrateDrop';
import { GoodIcon } from '../table3d/GoodIcon';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DoubleSide, Vector3, type Group, type Mesh, type MeshBasicMaterial, type Object3D } from 'three';
import type { PlayerId, ShipId, VoyageEventId } from '../../v07/game';
import type { FitPoint, SafeArea } from '../../ui/scene/CameraRig';
import { PLAYER_ISLAND_RADIUS, TARGET_ISLAND_RADIUS, seatPosition } from '../../ui/scene/layout';
import { Model, type ModelName } from '../../ui/scene/Model';
import { SEA_LEVEL, seaSurfaceY } from '../../ui/scene/seaWave';
import { shipPose } from '../../ui/scene/Ships';
import { boltPath } from '../../ui/scene/stormMath';
import { soundEngine } from '../audio/soundEngine';
import { useSwell, useWavePhase } from '../../ui/scene/SwellContext';
import type { ShipState } from '../../ui/scene/tableModel';
import type { BeatView } from '../beats/beatTimeline';
import type { ShipBeat } from '../beats/shipBeat';
import { around } from './focusMath';
import { actorsShown, framingOf, involved, keptOffset, stepActors, stepHit, type BeatActor, type BeatHit, type BeatSeat, type ShipOffset } from './beatStage';
import { Burst, WaterRing, fan } from './beatFx';
import { Barrage, Raiders } from './IslandForces';
import { BARRAGE, RAID, RAIDERS, barrageCue, raidCue, raiderSpot } from './islandForceMath';
import { SHOW_TEMPO } from './showTempo';
import { Spotlight } from './Spotlight';
import { SPOT_TIME, voyageSpotlight } from './spotlightMath';
import { TableCanvas, overviewPoints, platePosition, useTableLayout, type TablePin } from './TableCanvas';

// The V0.6 table (sea, weather, islands, ships) playing one V0.7 ship beat: the camera closes in
// on the ship, each pirate or guard sails in from the side of its own island, the ship takes the
// hit, and the tag above it (`tag`, see BeatTag) says what just happened, right where it happened.

/** Each actor appears this far from the ship, on the side of its own island, and sails in. */
const ACTOR_APPROACH = 18;
/**
 * Where each actor stops beside the ship, on the near side (toward the camera) so the tag above
 * the ship never covers it: pirates to the right, guards to the left, later ones further out.
 */
const ACTOR_LOOK: Readonly<Record<BeatActor['role'], { readonly model: ModelName; readonly scale: number; readonly dx: number }>> = {
  pirate: { model: 'ship-pirate-medium', scale: 0.45, dx: 1 },
  guard: { model: 'boat-row-small', scale: 1.2, dx: -1 },
};
const ACTOR_SPOT = { x: 7, z: 5, spread: 7 } as const;
/** How long after a step begins the ship takes the hit (an actor first has to arrive). */
const HIT_DELAY: Readonly<Record<BeatHit['kind'], number>> = { ram: 0.7, raid: RAID.ram, shield: 0.45, bastion: BARRAGE.shield, lightning: 0.2, push: 0.15, lift: 0.45, jolt: 0.15, beacon: SPOT_TIME.lock };
const HIT_LENGTH = 0.7;
/** Height the storm's bolt drops from onto a struck ship. */
const HIT_BOLT_HEIGHT = 28;
/** The whole picture flashes white as the bolt lands: bright, a dip, a second flicker. */
const WHITE_FLASH: Keyframe[] = [{ filter: 'none' }, { filter: 'brightness(3.4) saturate(0.2)' }, { filter: 'brightness(1.3)' }, { filter: 'brightness(2.6) saturate(0.4)' }, { filter: 'none' }];
/** Hits from an island at work: their word lands with the hit itself (the CSS delay is for the rest). */
const ISLAND_HITS: ReadonlySet<BeatHit['kind']> = new Set(['beacon', 'raid', 'bastion']);
const HIT_WORD: Partial<Record<BeatHit['kind'], string>> = labels<BeatHit['kind']>('misc.beat', ['ram', 'raid', 'shield', 'bastion', 'lightning', 'beacon']);
/** A pirate pulls back, then rams the ship: it starts moving at LUNGE_START and touches it at HIT_DELAY.ram. */
const LUNGE_START = 0.45;
const LUNGE_END = 1.0;
/** How far from the ship's middle a ram touches it. */
const HULL_RADIUS = 2.6;
/**
 * The beat card hangs just above and behind the ship: close enough to read as the ship's own, high
 * enough that the pirates and guards beside it (and what happens to them) stay clear below it.
 */
const TAG_HEIGHT = 8;
const TAG_BACK = 2;
/** The name over a pirate or guard boat sits this high. */
const ACTOR_TAG_HEIGHT = 3.2;
/** The close-up shows this much sea around the ship: room for the pirates and guards beside it. */
const CLOSE_UP_RADIUS = 15;
/** On a phone-wide screen the close-up is tighter: the ship fills the free space instead of sharing it with the islands around it. */
const CLOSE_UP_RADIUS_PHONE = 8;
/** Room kept round the lighthouse's lamp while its beam is on the ship, so its glow is not cut off. */
const LAMP_ROOM = 4;
/** Pixels kept above the lamp for its glow. */
const LAMP_CLEARANCE = 80;
/** Room above the ship for its tag, so the close-up keeps the whole tag on screen. */
const TAG_CLEARANCE = 300;

export interface BeatSceneProps {
  readonly seats: readonly BeatSeat[];
  /** Every ship launched this round. */
  readonly ships: readonly { readonly id: ShipId; readonly owner: PlayerId }[];
  readonly beat: ShipBeat;
  readonly view: BeatView;
  readonly weather: VoyageEventId | null;
  /** Screen margins kept clear of the HUD. */
  readonly safe: SafeArea;
  /** Called once the models are loaded and the shaders compiled; start the beat then. */
  readonly onReady: () => void;
  /** What the beat says right now, pinned above the ship during the close-up. */
  readonly tag: ReactNode;
  /** A click on the table (to play the next step). */
  readonly onClick?: () => void;
  /** Replaces the framing camera (the promo trailer films the beat from its own angles). */
  readonly camera?: ReactNode;
  /** No labels on the table at all: plates, tags and hit words (the trailer's clean shots). */
  readonly bare?: boolean;
}

/** The shallows and moored boats round an island: boats keep this far outside its shore. */
const ISLAND_REEF = 4;
/** Boats keep at least this far from each other and from the ship, so none sails into another. */
const BOAT_GAP = 8;
/** Rings and directions tried around the ship when looking for open water. */
const SPOT_RINGS = [8, 11, 14, 17, 20] as const;
const SPOT_DIRECTIONS = 24;

const actorKey = (actor: BeatActor): string => `${actor.role}-${actor.playerId}`;

/**
 * Where each pirate and guard of the beat stops beside the ship at `p`: pirates lean to its right
 * and guards to its left, on the near side, as close as open water allows. A spot is open water
 * when it is outside every island and its shallows and a boat's length from the ship and from the
 * boats placed before it. Worked out once for the whole beat so no boat moves when the next arrives.
 */
function actorSpots(p: Vector3, angles: readonly number[], actors: readonly BeatActor[]): ReadonlyMap<string, Vector3> {
  const obstacles = [{ x: 0, z: 0, radius: TARGET_ISLAND_RADIUS + ISLAND_REEF - 1 }, ...angles.map((a) => { const [x, , z] = seatPosition(a); return { x, z, radius: PLAYER_ISLAND_RADIUS + ISLAND_REEF }; })];
  const placed = new Map<string, Vector3>();
  for (const actor of actors) {
    const lean = ACTOR_LOOK[actor.role].dx;
    const taken = [...placed.values()];
    const fits = (c: Vector3): boolean =>
      Math.hypot(c.x - p.x, c.z - p.z) >= BOAT_GAP - 1 &&
      obstacles.every((o) => Math.hypot(c.x - o.x, c.z - o.z) >= o.radius) &&
      taken.every((t) => Math.hypot(c.x - t.x, c.z - t.z) >= BOAT_GAP);
    const candidates = SPOT_RINGS.flatMap((r) =>
      Array.from({ length: SPOT_DIRECTIONS }, (_, i) => {
        const a = (i / SPOT_DIRECTIONS) * Math.PI * 2;
        const c = new Vector3(p.x + Math.sin(a) * r, 0, p.z + Math.cos(a) * r);
        // Nearer is better; the wrong side of the ship and the far side (under its tag) cost extra.
        const cost = r + (Math.sin(a) * lean < 0 ? 5 : 0) + (Math.cos(a) < 0 ? 4 : 0);
        return { c, cost };
      }),
    ).filter(({ c }) => fits(c));
    const best = candidates.reduce<{ c: Vector3; cost: number } | null>((m, x) => (m === null || x.cost < m.cost ? x : m), null);
    // No open water at all: the old row beside the ship.
    placed.set(actorKey(actor), best?.c ?? new Vector3(p.x + lean * (ACTOR_SPOT.x + ACTOR_SPOT.spread * actor.order), 0, p.z + ACTOR_SPOT.z));
  }
  return placed;
}

interface Strike {
  /** The step's key: a new one replays the strike. */
  readonly key: number;
  readonly role: BeatActor['role'];
  /** Where the ship is. */
  readonly ship: Vector3;
  /** Seconds into the step when the ram touches (or the shield goes up). */
  readonly delay: number;
}

/**
 * Eases a group to `to`, riding the waves; starts at `from`. When its step is on screen a pirate
 * pulls back and rams the ship, and a guard rocks in place as it shields it.
 */
function ActorBoat({ from, to, model, scale, strike }: { readonly from: Vector3; readonly to: Vector3; readonly model: ModelName; readonly scale: number; readonly strike: Strike | null }) {
  const group = useRef<Group>(null);
  const body = useRef<Group>(null);
  const since = useRef<{ key: number; at: number } | null>(null);
  // Kept in state: a position prop that changes on re-render would snap the boat back.
  const [spawn] = useState(from);
  const swell = useSwell();
  const phase = useWavePhase();
  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    const ease = 1 - Math.exp(-delta * 6);
    g.position.x += (to.x - g.position.x) * ease;
    g.position.z += (to.z - g.position.z) * ease;
    g.position.y = seaSurfaceY(g.position.x, g.position.z, phase.current, swell.current.height) - SEA_LEVEL;
    const b = body.current;
    if (!b) return;
    b.position.set(0, 0, 0);
    b.rotation.set(0, 0, 0);
    if (strike && since.current?.key !== strike.key) since.current = { key: strike.key, at: clock.elapsedTime };
    // The lunge window, shifted with the moment of the hit (later when the cove's raiders join in).
    const lungeStart = (strike?.delay ?? HIT_DELAY.ram) - (HIT_DELAY.ram - LUNGE_START);
    const lungeEnd = (strike?.delay ?? HIT_DELAY.ram) + (LUNGE_END - HIT_DELAY.ram);
    const t = strike && since.current ? clock.elapsedTime - since.current.at : -1;
    if (!strike || t < lungeStart || t > lungeEnd) return;
    if (strike.role === 'pirate') {
      // Out to the hull and back: the group's own frame is turned by `heading`, so work in the world frame.
      const k = (t - lungeStart) / (lungeEnd - lungeStart);
      const reach = k < 0.45 ? 1 - (1 - k / 0.45) ** 3 : 1 - ((k - 0.45) / 0.55) ** 2;
      const dx = strike.ship.x - g.position.x;
      const dz = strike.ship.z - g.position.z;
      const dist = Math.hypot(dx, dz) || 1;
      const travel = Math.max(0, dist - HULL_RADIUS - 1) * reach;
      const local = new Vector3((dx / dist) * travel, 0, (dz / dist) * travel).applyAxisAngle(new Vector3(0, 1, 0), -g.rotation.y);
      b.position.copy(local);
      // Bow first: the boat was heading for its spot beside the ship, which can leave its stern to the hull.
      const face = Math.atan2(dx, dz) - g.rotation.y;
      const turned = Math.atan2(Math.sin(face), Math.cos(face));
      b.rotation.y = turned * Math.min(1, (t - lungeStart) / 0.12, (lungeEnd - t) / 0.12);
    } else {
      b.rotation.z = Math.sin(t * 14) * 0.12 * (1 - (t - lungeStart) / (lungeEnd - lungeStart));
    }
  });
  const [heading] = useState(() => Math.atan2(to.x - spawn.x, to.z - spawn.z));
  return (
    <group ref={group} position={spawn} rotation={[0, heading, 0]}>
      <group ref={body}>
        <Model name={model} scale={scale} />
      </group>
    </group>
  );
}

const SPARKS = fan(18, Math.PI * 1.3, 13, 10, 9);
const SPLINTERS = fan(10, Math.PI * 1.1, 9, 9, 14);
const GLITTER = fan(18, Math.PI * 2, 4.5, 7, 4);

/**
 * The pirates' ram: where each pirate boat touches the hull a flash, sparks, splinters and a
 * ring on the water burst outward (the ship shakes at the same moment, see Reaction).
 */
function RamFx({ ship, from, delay = HIT_DELAY.ram }: { readonly ship: Vector3; readonly from: Vector3; readonly delay?: number }) {
  const flash = useRef<Mesh>(null);
  const start = useRef<number | null>(null);
  const away = new Vector3(from.x - ship.x, 0, from.z - ship.z).normalize();
  const contact = new Vector3(ship.x + away.x * HULL_RADIUS, 0, ship.z + away.z * HULL_RADIUS);
  const facing = Math.atan2(away.x, away.z);
  useFrame(({ clock }) => {
    const m = flash.current;
    if (!m) return;
    start.current ??= clock.elapsedTime;
    const t = clock.elapsedTime - start.current - delay;
    m.visible = t >= 0 && t <= 0.25;
    if (!m.visible) return;
    m.scale.setScalar(1.2 + (t / 0.25) * 7);
    (m.material as MeshBasicMaterial).opacity = 1 - t / 0.25;
  });
  return (
    <>
      <mesh ref={flash} position={[contact.x, 2.6, contact.z]} visible={false}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#ffd27a" transparent toneMapped={false} />
      </mesh>
      <Burst at={contact} particles={SPARKS} color="#ffb347" size={0.55} delay={delay} length={0.8} gravity={9} facing={facing} />
      <Burst at={contact} particles={SPLINTERS} color="#8a5a2b" size={0.75} delay={delay} length={0.9} gravity={11} box facing={facing} />
      <WaterRing at={contact} color="#fff2c8" delay={delay} from={1} to={13} length={0.8} />
    </>
  );
}

/** The guards' shield: a blue dome flares around the ship, rings run out on the water, glitter rises. */
export function ShieldFx({ at, delay = HIT_DELAY.shield, color = '#7ec8ff', size = 1 }: { readonly at: Vector3; readonly delay?: number; readonly color?: string; readonly size?: number }) {
  const dome = useRef<Mesh>(null);
  const start = useRef<number | null>(null);
  useFrame(({ clock }) => {
    const m = dome.current;
    if (!m) return;
    start.current ??= clock.elapsedTime;
    const t = clock.elapsedTime - start.current - delay;
    m.visible = t >= 0 && t <= 1;
    if (!m.visible) return;
    const k = t / 1;
    m.scale.setScalar(size * (0.55 + 0.6 * Math.sin(Math.min(1, k * 1.6) * (Math.PI / 2))));
    (m.material as MeshBasicMaterial).opacity = 0.8 * (1 - k) * (0.65 + 0.35 * Math.sin(k * Math.PI * 6));
  });
  return (
    <>
      <mesh ref={dome} position={[at.x, 0, at.z]} visible={false}>
        <sphereGeometry args={[7.5, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshBasicMaterial color={color} transparent toneMapped={false} depthWrite={false} side={DoubleSide} />
      </mesh>
      <WaterRing at={at} color="#bfe4ff" delay={delay} from={1.2} to={13 * size} length={0.9} />
      <WaterRing at={at} color={color} delay={delay + 0.2} from={1.2} to={10 * size} length={0.8} />
      <Burst at={at} particles={GLITTER} color="#e8f6ff" size={0.5} delay={delay} length={1} gravity={-1.5} />
    </>
  );
}

/** What the ship takes: a ram per pirate, a shield for guards, a lightning bolt in a storm. */
function HitFx({ hit, at, from }: { readonly hit: BeatHit; readonly at: Vector3; readonly from: readonly Vector3[] }) {
  const mesh = useRef<Object3D>(null);
  const start = useRef<number | null>(null);
  const canvas = useThree((state) => state.gl.domElement);
  // A jagged bolt like the storm's own, laid out anew for each strike.
  const bolt = useMemo(() => boltPath([at.x, at.z], HIT_BOLT_HEIGHT, Math.random) as [number, number, number][], [at.x, at.z, hit.key]);
  useEffect(() => {
    if (hit.kind !== 'lightning') return undefined;
    // The thunderclap and the flash go off together: heard late, it would pass for the ship sinking.
    const timer = setTimeout(() => {
      canvas.animate?.(WHITE_FLASH, { duration: 450, easing: 'ease-out' });
      soundEngine.playSfx('storm-strike');
    }, HIT_DELAY.lightning * 1000);
    return () => clearTimeout(timer);
  }, [canvas, hit.kind, hit.key]);
  // The whole picture jolts when a ram lands.
  useEffect(() => {
    if (hit.kind !== 'ram' && hit.kind !== 'raid') return undefined;
    const timer = setTimeout(
      () =>
        canvas.animate?.(
          [{ transform: 'translate(0, 0)' }, { transform: 'translate(-9px, 5px)' }, { transform: 'translate(8px, -6px)' }, { transform: 'translate(-5px, 3px)' }, { transform: 'translate(0, 0)' }],
          { duration: 420, easing: 'ease-out' },
        ),
      HIT_DELAY[hit.kind] * 1000,
    );
    return () => clearTimeout(timer);
  }, [canvas, hit.kind, hit.key]);
  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    start.current ??= clock.elapsedTime;
    const t = clock.elapsedTime - start.current - HIT_DELAY[hit.kind];
    // Two quick flickers, then gone.
    m.visible = t >= 0 && t <= HIT_LENGTH && Math.sin((t / HIT_LENGTH) * Math.PI * 4) > 0;
  });
  if (hit.kind === 'ram' || hit.kind === 'raid') return <>{from.map((spot, i) => <RamFx key={i} ship={at} from={spot} delay={HIT_DELAY[hit.kind]} />)}</>;
  if (hit.kind === 'shield') return <ShieldFx at={at} />;
  // The fortress's guard: its own shield, then the fort's golden one over it (+2).
  if (hit.kind === 'bastion')
    return (
      <>
        <ShieldFx at={at} delay={HIT_DELAY.bastion} />
        <ShieldFx at={at} delay={HIT_DELAY.bastion + 0.25 * SHOW_TEMPO} color="#ffc94a" size={1.3} />
      </>
    );
  if (hit.kind !== 'lightning') return null;
  return (
    <group ref={mesh} visible={false}>
      <Line points={bolt} color="#b9c8ff" lineWidth={16} transparent opacity={0.3} />
      <Line points={bolt} color="#fbfbff" lineWidth={5} />
    </group>
  );
}

/**
 * Moves the ship with what happens to it. A push carries it on and help raises it, and it keeps
 * what it gained (`before` is where it rests now, `after` where the step on screen leaves it, from
 * the moment that step lands): it never slides back or drops until the outcome lets go. Rams and
 * other trouble shake it where it is.
 */
function Reaction({ hit, heading, before, after, releasing, children }: { readonly hit: BeatHit | null; readonly heading: number; readonly before: ShipOffset; readonly after: ShipOffset; readonly releasing: boolean; readonly children: ReactNode }) {
  const group = useRef<Group>(null);
  const since = useRef<{ key: number; at: number } | null>(null);
  const at = useRef<ShipOffset>({ forward: 0, up: 0 });
  useFrame(({ clock }, delta) => {
    const g = group.current;
    if (!g) return;
    if (hit && since.current?.key !== hit.key) since.current = { key: hit.key, at: clock.elapsedTime };
    const t = hit && since.current ? clock.elapsedTime - since.current.at - HIT_DELAY[hit.kind] : -1;
    const target = hit && t >= 0 ? after : before;
    // Glide there and stay: a firm ease, no spring back.
    // Letting go at the outcome, let go slower than the ship's own glide into port (Ships.tsx, 2.2) so the two never add up to a slide back.
    const ease = 1 - Math.exp(-delta * (releasing ? 1.5 : 5));
    at.current = { forward: at.current.forward + (target.forward - at.current.forward) * ease, up: at.current.up + (target.up - at.current.up) * ease };
    let { forward } = at.current;
    let side = 0;
    if (hit && !LIFT_HITS.has(hit.kind) && hit.kind !== 'push' && t >= 0 && t <= HIT_LENGTH) side = Math.sin(t * 60) * 0.9 * (1 - t / HIT_LENGTH);
    if (hit?.kind === 'push' && t >= 0 && t <= HIT_LENGTH) forward += Math.sin((t / HIT_LENGTH) * Math.PI) * 0.4;
    g.position.set(Math.sin(heading) * forward + Math.cos(heading) * side, at.current.up, Math.cos(heading) * forward - Math.sin(heading) * side);
  });
  return <group ref={group}>{children}</group>;
}

/** Hits that raise the ship rather than shake it. */
const LIFT_HITS: ReadonlySet<BeatHit['kind']> = new Set(['lift', 'shield', 'bastion', 'beacon']);

export interface BeatLayerInput {
  readonly beat: ShipBeat;
  readonly view: BeatView;
  readonly angles: readonly number[];
  readonly laneOf: (id: PlayerId) => number;
  readonly weather: VoyageEventId | null;
  readonly tag: ReactNode;
  /** Seats, for the name and color on each pirate and guard boat. */
  readonly seats: readonly BeatSeat[];
  /** Ships whose beats are already played: a wreck stays where it was pushed to instead of snapping back when the next beat starts. */
  readonly settled?: readonly ShipBeat[];
  /** Stay on the ship with its tag after the beat is over (the tutorial host is explaining its result). */
  readonly hold?: boolean;
}

export interface BeatLayer {
  /** The close-up on the ship while the beat plays; the whole table before and after. */
  readonly camera: FitPoint[] | null;
  readonly ringed: ReadonlySet<PlayerId>;
  readonly focusState: ShipState;
  readonly wrapShip: (id: ShipId, ship: ReactNode) => ReactNode;
  readonly pins: TablePin[];
  readonly scene: ReactNode;
}

/**
 * What one ship beat adds to the shared table: the close-up, the pirates and guards sailing in,
 * the hit, the ship's reaction and the tag above it. Used by the beat preview and the round.
 */
export function beatLayer({ beat, view, angles, laneOf, weather, tag, seats, settled = [], hold = false }: BeatLayerInput): BeatLayer {
  const focusLane = laneOf(beat.owner);
  const focusPose = shipPose(angles[focusLane]!, 'sailing');
  const actors = actorsShown(beat, view);
  const hit = stepHit(beat, view, weather);
  // Where the ship rests: what the steps so far gained it, kept until the outcome. Then an arriving
  // ship lets go as it sails on into port; a sinking one goes down where it was pushed to.
  const all = keptOffset(beat, beat.steps.length, weather);
  const kept = view.showOutcome
    ? (() => {
        const rest = beat.outcome === 'sank' ? { forward: all.forward, up: 0 } : { forward: 0, up: 0 };
        return { before: rest, after: rest };
      })()
    : { before: keptOffset(beat, Math.max(0, view.stepsShown - 1), weather), after: keptOffset(beat, view.stepsShown, weather) };
  const striking = stepActors(beat, view);
  const framing = framingOf(view, hold);
  // Islands at work on the ship (the lighthouse's beam, the cove's raiders, the fortress's guns):
  // the close-up widens to take in where they come from.
  const lookup = { angleOf: (id: PlayerId) => angles[laneOf(id)]!, islandOf: (id: PlayerId) => seats.find((s) => s.id === id)?.island ?? null };
  const spotlight = framing === 'ship' ? voyageSpotlight(beat, view, lookup) : null;
  const raid = framing === 'ship' ? raidCue(beat, view, lookup) : null;
  const barrage = framing === 'ship' ? barrageCue(beat, view, lookup) : null;
  const sources: FitPoint[] = [
    ...(spotlight ? [{ position: spotlight.lamp, clearance: LAMP_CLEARANCE }, ...around(spotlight.lamp, LAMP_ROOM)] : []),
    ...(raid ? around(raid.path[0]!, LAMP_ROOM) : []),
    ...(barrage ? [{ position: barrage.fort, clearance: LAMP_CLEARANCE }] : []),
  ];
  const closeUp = typeof window !== 'undefined' && window.innerWidth <= 640 ? CLOSE_UP_RADIUS_PHONE : CLOSE_UP_RADIUS;
  const p = focusPose.position;
  // The tag goes where the ship is: pushed on during the steps, then in port once it arrives.
  const shipAt = view.showOutcome && beat.outcome !== 'sank' ? shipPose(angles[focusLane]!, 'arrived').position : p;
  const dieSkills = beat.skills.filter((m) => m.at === 'die');
  const skillNow =
    view.showOutcome
      ? (beat.skills.find((m) => m.at === 'outcome') ?? null)
      : view.skillsShown > 0 && view.stepsShown === 0 && !view.showCargo
        ? (dieSkills[view.skillsShown - 1] ?? null)
        : null;
  // Where the crates go overboard: the ship at sea, pushed on by what the steps gained it.
  const dropAt = new Vector3(p.x + Math.sin(focusPose.heading) * all.forward, 0, p.z + Math.cos(focusPose.heading) * all.forward);
  const spots = actorSpots(p, angles, actorsShown(beat, { ...view, stepsShown: beat.steps.length }));
  const spotOf = (actor: BeatActor): Vector3 => spots.get(actorKey(actor))!;
  const seatOf = (id: PlayerId) => seats.find((s) => s.id === id);
  // Same wrapper as the live ship had, so React keeps it (and where it rests) across the change of beat.
  const wrapSettled = (id: ShipId, body: ReactNode): ReactNode => {
    const done = settled.find((b) => b.shipId === id);
    if (!done) return body;
    const rest = done.outcome === 'sank' ? { forward: keptOffset(done, done.steps.length, weather).forward, up: 0 } : { forward: 0, up: 0 };
    return (
      <Reaction hit={null} heading={shipPose(angles[laneOf(done.owner)]!, 'sailing').heading} before={rest} after={rest} releasing>
        {body}
      </Reaction>
    );
  };
  return {
    camera:
      framing === 'ship'
        ? [...around([p.x, 0, p.z], closeUp), ...(shipAt === p ? [] : around([shipAt.x, 0, shipAt.z], closeUp / 2)), { position: [shipAt.x, TAG_HEIGHT, shipAt.z - TAG_BACK] as const, clearance: TAG_CLEARANCE }, ...sources]
        : null,
    ringed: framing === 'ship' ? involved(beat) : new Set(),
    focusState: view.showOutcome ? (beat.outcome === 'sank' ? 'sunk' : 'arrived') : 'sailing',
    wrapShip: (id, body) =>
      id === beat.shipId ? (
        <Reaction hit={hit} heading={focusPose.heading} before={kept.before} after={kept.after} releasing={view.showOutcome}>
          {body}
        </Reaction>
      ) : (
        wrapSettled(id, body)
      ),
    pins: [
      // The tag follows where a push carries the ship, so its pointer keeps aiming at the hull.
      { id: `tag-${beat.shipId}`, position: [shipAt.x + Math.sin(focusPose.heading) * kept.after.forward, TAG_HEIGHT, shipAt.z - TAG_BACK + Math.cos(focusPose.heading) * kept.after.forward], glide: true, clamp: true, node: tag, hidden: !(framing === 'ship' && view.showStart) },
      // A big word at the moment of impact, so what hit the ship is unmistakable.
      ...(hit && HIT_WORD[hit.kind]
        ? [{ id: `hit-${beat.shipId}-${hit.key}`, position: [p.x, 5, p.z] as const, node: (
              <span>
                <span className={`hit-word ${hit.kind}`} style={ISLAND_HITS.has(hit.kind) ? { animationDelay: `${Math.round((HIT_DELAY[hit.kind] - 0.05) * 1000)}ms` } : undefined}>
                  {HIT_WORD[hit.kind]}
                </span>
              </span>
            ), hidden: framing !== 'ship' }]
        : []),
      // V0.8 prototype: the skill's name in gold over the ship as it goes off: with the die (until the next thing
      // happens to it), or with the outcome.
      ...(skillNow
        ? [{ id: `skill-${beat.shipId}-${skillNow.effect}`, // Below the ship on screen (toward the camera): the tag hangs above it.
          position: [p.x, 1.2, p.z + 5] as const, node: (
              <span>
                <span className={`skill-word ${skillNow.tone}`}>
                  {skillNow.name}
                  <small>{skillNow.text}</small>
                </span>
              </span>
            ), hidden: framing !== 'ship' }]
        : []),
      // V0.8 prototype: a "−1" over the water where the latest lost crate went under.
      ...(view.dropsShown > 0 && !view.showOutcome
        ? [{ id: `drop-${beat.shipId}-${view.dropsShown}`, position: [dropLanding(dropAt, focusPose.heading, view.dropsShown - 1).x, 2.4, dropLanding(dropAt, focusPose.heading, view.dropsShown - 1).z] as const, node: (
              <span>
                <span className="drop-word">
                  −1 <GoodIcon good={beat.dropped[view.dropsShown - 1]!} size="sm" />
                </span>
              </span>
            ), hidden: framing !== 'ship' }]
        : []),
      // Whose boat each pirate and guard is, right over it.
      ...actors.map((actor): TablePin => {
        const spot = spotOf(actor);
        const seat = seatOf(actor.playerId);
        return {
          id: `actor-${beat.shipId}-${actor.role}-${actor.playerId}`,
          position: [spot.x, ACTOR_TAG_HEIGHT, spot.z],
          node: (
            <span className={`actor-tag ${actor.role}`} style={{ borderColor: seat?.color ?? '#888' }}>
              {actor.role === 'pirate' ? ROLE_LABELS.pirate : ROLE_LABELS.guard} · {seat?.isViewer ? t('misc.you') : (seat?.name ?? actor.playerId)}
            </span>
          ),
          hidden: framing !== 'ship',
        };
      }),
    ],
    scene: (
      <>
        {actors.map((actor) => {
          const look = ACTOR_LOOK[actor.role];
          const to = spotOf(actor);
          const strikeNow = hit && striking.some((a) => a.role === actor.role && a.playerId === actor.playerId);
          const [hx, , hz] = seatPosition(angles[laneOf(actor.playerId)]!);
          const away = new Vector3(hx - to.x, 0, hz - to.z).normalize().multiplyScalar(ACTOR_APPROACH);
          return (
            <ActorBoat
              key={`${beat.shipId}-${actor.role}-${actor.playerId}`}
              from={to.clone().add(away)}
              to={to}
              model={look.model}
              scale={look.scale}
              strike={strikeNow ? { key: hit.key, role: actor.role, ship: new Vector3(p.x, 0, p.z), delay: HIT_DELAY[hit.kind] } : null}
            />
          );
        })}
        {hit && (
          <HitFx
            key={`${beat.shipId}-${hit.key}`}
            hit={hit}
            at={focusPose.position}
            from={[...striking.filter((a) => a.role === 'pirate').map(spotOf), ...(raid ? Array.from({ length: RAIDERS }, (_, i) => new Vector3(...raiderSpot(raid, i))) : [])]}
          />
        )}
        {/* V0.8 prototype: each lost crate goes overboard where the ship is, one per 'drop' cue. */}
        {beat.dropped.slice(0, view.dropsShown).map((good, i) => (
          <CrateDrop key={`${beat.shipId}-drop-${i}`} good={good} at={dropAt} heading={focusPose.heading} index={i} />
        ))}
        {raid && <Raiders key={raid.key} cue={raid} />}
        {barrage && <Barrage key={barrage.key} cue={barrage} />}
        {spotlight && <Spotlight key={spotlight.key} cue={spotlight} />}
      </>
    ),
  };
}

export function BeatScene({ seats, ships, beat, view, weather, safe, onReady, tag, onClick, camera, bare = false }: BeatSceneProps) {
  const { angles, laneOf } = useTableLayout(seats);
  const layer = beatLayer({ beat, view, angles, laneOf, weather, tag, seats });
  // Keyed by the islands' ids, so the framing is recomputed only when an island is chosen.
  const islandKey = seats.map((s) => s.island).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const overview = useMemo(() => overviewPoints(angles, seats.map((s) => s.island)), [angles, islandKey]);
  const related = involved(beat);
  const framing = framingOf(view);
  const tableShips = ships.map((ship) => ({ ...ship, state: ship.id === beat.shipId ? layer.focusState : ('sailing' as const) }));
  const pins: TablePin[] = [
    ...seats.map(
      (s, i): TablePin => ({
        id: `seat-${s.id}`,
        position: platePosition(angles[i]!),
        node: (
          <span className={`beat3d-plate ${framing === 'ship' && !related.has(s.id) ? 'dim' : ''}`} style={{ borderColor: s.color }}>
            {s.isViewer ? t('misc.you') : s.name}
          </span>
        ),
      }),
    ),
    ...layer.pins,
  ];

  return (
    <TableCanvas
      seats={seats}
      weather={weather}
      ships={tableShips}
      cameraPoints={layer.camera ?? overview}
      {...(camera ? { camera } : {})}
      safe={safe}
      ringed={layer.ringed}
      wrapShip={layer.wrapShip}
      pins={bare ? [] : pins}
      onReady={onReady}
      {...(onClick ? { onClick } : {})}
    >
      {layer.scene}
    </TableCanvas>
  );
}
