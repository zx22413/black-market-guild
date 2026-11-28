import { LANDMARK_DESIGNS, landmarkParts, type LandmarkDesign, type LandmarkId } from '../../ui/scene/buildings/landmarks';
import { bounds } from '../../ui/scene/buildings/polyhedra';
import type { IslandGround } from '../../ui/scene/IslandBase';
import { HEADLAND_AT } from '../../ui/scene/buildings/islands/smugglerPort';
import { FORTRESS_BASE, FREE_PORT_BASE, LIGHTHOUSE_BASE, LUMBER_BASE, MINE_BASE, PIRATE_COVE_BASE, SMUGGLER_PORT_BASE, SPICE_ISLES_BASE, type IslandBaseShape } from '../../ui/scene/islandBaseShapes';
import type { FoamSegment, IslandAnnex, SeaPoint, SeatShores } from '../../ui/scene/islandShape';
import type { Vec3 } from '../../ui/scene/layout';
import type { IslandId } from '../../v07/game';

// What a guild island looks like once its island is chosen (docs/game-design.md §11): the ground
// takes the island's colors and its landmark pieces stand on the free ground around the four
// asset lots, in island space (+z toward the dock, on top of the plateau). The dock side in front
// of the lots is the warehouse's (`InvestIsland`), so the landmark building takes the yard in the
// middle, beside the pennant. Islands without an entry keep the default grass, palms and crates.


export interface SceneryPiece {
  readonly design: LandmarkId;
  readonly at: Vec3;
  readonly scale: number;
  /** Turn about +y in radians. */
  readonly turn?: number;
  /**
   * The island's big landmark, authored at the back (-z): it may reach past the plateau onto the
   * cliff top (`RIM`) or rise out of the sea (`SEA_FOOT`), and only its footing has to stay clear
   * of the lots. On the table it is turned to whichever side faces away from the camera
   * (`backdropTurn`), so it never hides an island's buildings, your own included.
   */
  readonly backdrop?: boolean;
  /**
   * Laid into the ground and threading between the lots rather than standing in one spot, and free to
   * run off the plateau down the cliff (the free port's canal): placed in island space at scale 1, its
   * parts each kept clear of the lots one by one rather than as one box.
   */
  readonly laidIn?: boolean;
  /**
   * Down on the island's own low ground below the plateau (a beach of a Blender-built base, `IslandScenery.base`),
   * so it stands off the plateau: the smuggling port's rowboat pulled up on the shingle.
   */
  readonly ashore?: boolean;
}

/**
 * An island base built in Blender in place of the round craggy cliff (scripts/blender/build-island-*.py): the part
 * that stays put (`public/models/islands/<model>-body.glb`, island space) and the headland that turns with the
 * backdrop (`<model>-headland.glb`, authored at the back), with their waterlines.
 */
export interface IslandBaseModel {
  readonly model: string;
  readonly shape: IslandBaseShape;
  /** False when nothing of the base turns with the backdrop (it stands on the body itself): no headland model. */
  readonly headland?: boolean;
}

export interface IslandScenery {
  readonly name: string;
  /** Plateau and cliff colors, sampled from the Kenney colormap like the swatches (docs/art/lowpoly-style.md). */
  readonly ground: IslandGround;
  readonly pieces: readonly SceneryPiece[];
  /**
   * Widens the island's cliff under the backdrop, authored on the back like the backdrop, so a
   * landmass as big as the mine's mountain grows out of the island instead of the sea beside it.
   */
  readonly annex?: { readonly center: SeaPoint; readonly radii: SeaPoint };
  /** A Blender-built base that replaces the island's cliff, turf and dock (and makes `annex` unnecessary). */
  readonly base?: IslandBaseModel;
}

/** The grass slab's top above the plateau origin (`IslandBase`: centered 0.2 up, 0.5 thick); thin pieces would sink below it. */
const TURF = 0.25;
/** The cliff top beyond the grass, where a backdrop stands. */
const RIM = -0.2;
/** Below the waterline (the plateau is 2.6 up): for a backdrop that rises out of the sea. */
const SEA_FOOT = -3.6;

export const ISLAND_SCENERY: Readonly<Partial<Record<IslandId, IslandScenery>>> = {
  'spice-isles': {
    name: '香料群島',
    ground: { top: '#b06041', cliff: '#e2c28a' },
    // Red-earth terraces fanning down to a black sand beach, a hairpin road on a stone causeway, a stilted pier, and the
    // spice house's walled garden podium (docs/art/island-base-research.md §11–14).
    base: { model: 'spice-isles', shape: SPICE_ISLES_BASE },
    pieces: [
      { design: 'spice-stall', at: [0.3, TURF, 3.25], scale: 2 },
      // On the walled garden podium, its top flush with the yard.
      { design: 'windtower-house', at: [0, TURF, -9.05], scale: 2.3, backdrop: true },
      { design: 'drying-floor', at: [-1.0, TURF, -0.5], scale: 1.1 },
      { design: 'nutmeg-tree', at: [-5.6, TURF, -3.6], scale: 1.6 },
      // Off to the side at the back, where your own island's camera sees it past the buildings.
      { design: 'smoking-shed', at: [5.9, TURF, -3.6], scale: 1.1, turn: Math.PI / 2 },
      { design: 'nutmeg-tree', at: [5.6, TURF, 3.8], scale: 1.4, turn: Math.PI },
      // On the quay side, its boom swinging out over the cliff edge toward the dock.
      { design: 'cargo-derrick', at: [-5.3, TURF, 4.6], scale: 1.1, turn: -Math.PI / 2 },
    ],
  },
  mine: {
    name: '礦山島',
    ground: { top: '#868ba1', cliff: '#636378' },
    // Fractured grey rock like the mountain's, a small square quarry pit, an incline railway to the wharf, a spoil fan,
    // and a natural talus at the mountain's foot (docs/art/island-base-research.md §19–22).
    base: { model: 'mine', shape: MINE_BASE },
    pieces: [
      { design: 'shaft-house', at: [0.3, TURF, 2.42], scale: 2 },
      { design: 'mountain', at: [0, SEA_FOOT, -11.2], scale: 6, backdrop: true },
      { design: 'ore-cart', at: [-1.0, TURF, -0.3], scale: 1.1, turn: Math.PI / 2 },
      { design: 'spoil-heap', at: [5.5, TURF, 3.7], scale: 1.4 },
      { design: 'pine', at: [-5.3, TURF, 4.8], scale: 1.5 },
      { design: 'crag', at: [-5.75, TURF, -3.55], scale: 1.4 },
      { design: 'crag', at: [5.95, TURF, -3.4], scale: 1.3, turn: Math.PI },
    ],
  },
  'smuggler-port': {
    name: '走私港',
    // The colormap's purples are all saturated, so the heath is an even blend of its #5a38b7 and grey-violet #68687d.
    ground: { top: '#625297', cliff: '#45454f' },
    // The basalt-column island, its cove, quay and beach, and the headland with the cave and the sea arch (docs/art/island-base-research.md §6–7).
    base: { model: 'smuggler-port', shape: SMUGGLER_PORT_BASE },
    pieces: [
      { design: 'arms-cache', at: [0.3, TURF, 3.25], scale: 2 },
      { design: 'smuggler-cave', at: [HEADLAND_AT[0], 0, HEADLAND_AT[1]], scale: 1, backdrop: true },
      // Pulled up on the shingle beach in the bay on the right (the beach's top is 0.22, 2.38 below the plateau).
      { design: 'rowboat', at: [9.8, -2.37, 7.4], scale: 1.6, turn: 0.5, ashore: true },
      { design: 'heather', at: [-1.0, TURF, -0.6], scale: 1.1 },
      { design: 'heather', at: [-5.3, TURF, 5.0], scale: 0.8, turn: 1 },
      { design: 'basalt-columns', at: [-5.75, TURF, -3.55], scale: 1.4 },
      { design: 'basalt-columns', at: [5.95, TURF, -3.4], scale: 1.2, turn: 2 },
    ],
  },
  'pirate-cove': {
    name: '海盜灣',
    ground: { top: '#e2c28a', cliff: '#e0a57e' },
    // A low, slanting sand oval with a lopsided harbour bitten out of the front, a boardwalk and a barrel pontoon, and a
    // broad flat beach round the back and sides for the careened ship (docs/art/island-base-research.md §11–17).
    base: { model: 'pirate-cove', shape: PIRATE_COVE_BASE },
    pieces: [
      { design: 'plunder-sale', at: [0.3, TURF, 3.25], scale: 2 },
      // Hauled up on the broad back beach (its top 0.55, 2.05 below the plateau), its log ways under the hull.
      { design: 'careened-ship', at: [0, -2.05, -13.1], scale: 3, turn: -0.45, backdrop: true },
      { design: 'beach-battery', at: [-5.6, TURF, -3.8], scale: 1.5, turn: -Math.PI / 2 },
      { design: 'boucan', at: [-1.0, TURF, -0.5], scale: 1.5 },
      { design: 'rowboat', at: [5.3, TURF, 3.9], scale: 1.6, turn: 2.8 },
    ],
  },
  lumber: {
    name: '船塢島',
    // A mossy forest floor: an even blend of the colormap's forest green #248d6d and dark wood #845442.
    ground: { top: '#547057', cliff: '#845442' },
    // Ice-worn pink granite domes with spruce on their crowns, a log slide, a crib wharf, skerries, and a granite knoll
    // for the windmill (docs/art/island-base-research.md §19).
    base: { model: 'lumber', shape: LUMBER_BASE },
    pieces: [
      { design: 'saw-pit', at: [0.3, TURF, 3.25], scale: 2 },
      { design: 'paltrok', at: [0, RIM, -11.4], scale: 2.8, turn: 0.55, backdrop: true },
      { design: 'plank-stack', at: [-1.0, TURF, -0.5], scale: 1.5 },
      { design: 'spruce', at: [-5.5, TURF, -3.7], scale: 1.7 },
      { design: 'spruce', at: [-6.6, TURF, -3.3], scale: 1.3, turn: 1 },
      { design: 'spruce', at: [5.95, TURF, -3.4], scale: 1.6, turn: 2 },
      { design: 'stump', at: [5.3, TURF, 3.9], scale: 1.6 },
    ],
  },
  'free-port': {
    name: '自由港',
    // A cream-paved quay over warm ochre rock, so the painted houses stand out.
    ground: { top: '#fce2c4', cliff: '#ca845c' },
    // A cross-shaped town of brick quay walls with white coping, a low quay a step down by the water, a curved mole round
    // a basin, and an arm each way for the houses to stand on (docs/art/island-base-research.md §24).
    base: { model: 'free-port', shape: FREE_PORT_BASE, headland: false },
    pieces: [
      // The canal, its toll gate in place of the old customs booth, its boats and its townsfolk.
      { design: 'canal', at: [0, 0, 0], scale: 1, laidIn: true },
      // On the square's paving, on the arm it is turned to.
      { design: 'willemstad-row', at: [0, TURF, -11], scale: 3, turn: 0.4, backdrop: true },
      { design: 'rowboat', at: [-5.6, TURF, -3.6], scale: 1.4, turn: 2 },
    ],
  },
  fortress: {
    name: '要塞島',
    // A sage garrison green, an even blend of the default grass #79b35a and slate #84899f, over grey rock.
    ground: { top: '#7e9e7c', cliff: '#797e97' },
    // A bastioned rampart (battered face, cordon, coping, sentry boxes) on a fractured limestone reef, a grass glacis
    // round the parade ground, a tunnel gate from the water gate's landing, and a tombolo out to a watch rock; the star
    // fort stands on its own limestone ledge (docs/art/island-base-research.md §24).
    base: { model: 'fortress', shape: FORTRESS_BASE },
    pieces: [
      { design: 'guardhouse', at: [0.3, TURF, 3.25], scale: 2 },
      { design: 'star-fort', at: [0, RIM, -13.6], scale: 3.1, backdrop: true },
      { design: 'rowboat', at: [5.3, TURF, 3.9], scale: 1.6, turn: 0.3 },
    ],
  },
  lighthouse: {
    name: '燈塔島',
    // Deep sea-green headland turf over white chalk cliffs, for the white tower to stand out against.
    ground: { top: '#3ea87a', cliff: '#bebed6' },
    // White chalk cliffs with flint seams, a shield of straight faces cut by two dry valleys and the dock's chine, a
    // chalk islet and stacks, and the beacon's promontory (docs/art/island-base-research.md §9).
    base: { model: 'lighthouse', shape: LIGHTHOUSE_BASE },
    pieces: [
      { design: 'lookout', at: [0.3, TURF, 3.25], scale: 2 },
      // On the promontory's turf, flush with the yard.
      { design: 'coal-beacon', at: [0, TURF, -10.4], scale: 3, backdrop: true },
      { design: 'rowboat', at: [5.3, TURF, 3.9], scale: 1.6, turn: 0.3 },
    ],
  },
};

/** Turns about the island's center that move a backdrop from the back to the left or right side. */
export const BACKDROP_TURNS = [0, Math.PI / 2, -Math.PI / 2] as const;

/**
 * The turn that puts a backdrop on the side of an island facing away from the table camera
 * (which looks toward -z), given the island's heading (`playerIslandHeading`). The back,
 * turned by θ and then by the heading, points along world z = -cos(heading + θ).
 */
export function backdropTurn(heading: number): number {
  const away = (turn: number): number => Math.round(Math.cos(heading + turn) * 1e9);
  return BACKDROP_TURNS.reduce((best, turn) => (away(turn) > away(best) ? turn : best));
}

/** Island space to island space: turn about +y the way three.js does. */
function turnPoint([x, z]: SeaPoint, turn: number): SeaPoint {
  return [x * Math.cos(turn) + z * Math.sin(turn), -x * Math.sin(turn) + z * Math.cos(turn)];
}

/**
 * The waterlines of the chosen island's Blender-built base in island space, its headland turned with the backdrop
 * (for `islandShorelines`); null if the island keeps the craggy cliff.
 */
export function islandBaseShores(island: IslandId | null, heading: number): SeatShores | null {
  const base = island ? ISLAND_SCENERY[island]?.base : undefined;
  if (!base) return null;
  const turn = backdropTurn(heading);
  return [base.shape.headlandShore.map((p) => turnPoint(p, turn)), base.shape.shore];
}

/**
 * The real waterlines of the chosen island's Blender-built base for the sea foam, in island space: the headland's
 * turned with the backdrop, then the body's; null if the island keeps the craggy cliff.
 */
export function islandBaseFoam(island: IslandId | null, heading: number): (readonly FoamSegment[])[] | null {
  const base = island ? ISLAND_SCENERY[island]?.base : undefined;
  if (!base) return null;
  const turn = backdropTurn(heading);
  const head = base.shape.headlandFoam.map(([ax, az, bx, bz]): FoamSegment => {
    const [px, pz] = turnPoint([ax, az], turn);
    const [qx, qz] = turnPoint([bx, bz], turn);
    return [px, pz, qx, qz];
  });
  return head.length ? [head, base.shape.foam] : [base.shape.foam];
}

/** The chosen island's cliff annex on the table, turned with its backdrop; null if it has none. */
export function islandAnnex(island: IslandId | null, heading: number): IslandAnnex | null {
  const annex = island ? ISLAND_SCENERY[island]?.annex : undefined;
  return annex ? { ...annex, turn: backdropTurn(heading) } : null;
}

/** Each landmark design's height, measured once: building its parts to measure them is slow, and the table camera asks on every render. */
const heights = new WeakMap<LandmarkDesign, number>();
function landmarkHeight(design: LandmarkDesign): number {
  let height = heights.get(design);
  if (height === undefined) {
    height = bounds(landmarkParts(design)).max[1];
    heights.set(design, height);
  }
  return height;
}

/**
 * The top of the chosen island's backdrop in island space (+z toward the dock, y from the plateau
 * origin), on the side it is turned to; null if the island has no scenery. The table camera keeps it
 * in frame, so a tall landmark on the far island is not cut off by the top of the screen.
 */
export function backdropTop(island: IslandId | null, heading: number): Vec3 | null {
  const piece = island ? ISLAND_SCENERY[island]?.pieces.find((p) => p.backdrop) : undefined;
  if (!piece) return null;
  const top = piece.at[1] + landmarkHeight(LANDMARK_DESIGNS[piece.design]) * piece.scale;
  const turn = backdropTurn(heading);
  const [x, , z] = piece.at;
  return [x * Math.cos(turn) + z * Math.sin(turn), top, -x * Math.sin(turn) + z * Math.cos(turn)];
}

/**
 * The lamp of the chosen island's backdrop beacon (the lighthouse's fire basket) in island space,
 * on the side the backdrop is turned to; null if the island's backdrop has no beacon.
 */
export function beaconAt(island: IslandId | null, heading: number): Vec3 | null {
  const piece = island ? ISLAND_SCENERY[island]?.pieces.find((p) => p.backdrop) : undefined;
  const design: LandmarkDesign | undefined = piece ? LANDMARK_DESIGNS[piece.design] : undefined;
  if (!piece || !design?.beacon) return null;
  const spin = piece.turn ?? 0;
  const [bx, by, bz] = design.beacon.at;
  // The piece's own turn, then its scale and place, then the backdrop's turn round the island.
  const x = piece.at[0] + (bx * Math.cos(spin) + bz * Math.sin(spin)) * piece.scale;
  const z = piece.at[2] + (-bx * Math.sin(spin) + bz * Math.cos(spin)) * piece.scale;
  const turn = backdropTurn(heading);
  return [x * Math.cos(turn) + z * Math.sin(turn), piece.at[1] + by * piece.scale, -x * Math.sin(turn) + z * Math.cos(turn)];
}

/** Where the chosen island's backdrop stands in island space (its footing), on the side it is turned to; null if none. */
export function backdropAt(island: IslandId | null, heading: number): Vec3 | null {
  const piece = island ? ISLAND_SCENERY[island]?.pieces.find((p) => p.backdrop) : undefined;
  if (!piece) return null;
  const turn = backdropTurn(heading);
  const [x, y, z] = piece.at;
  return [x * Math.cos(turn) + z * Math.sin(turn), y, -x * Math.sin(turn) + z * Math.cos(turn)];
}
