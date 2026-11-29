import { t } from '../../i18n';
import { SHIP_TYPE_LABELS } from '../labels';
import type { WorksMode } from '../scene/ships/dockWorksShow';
import type { ReactNode } from 'react';
import type { Action, Goods, PlayerId, ShipId } from '../../v07/game';
import type { FitPoint, SafeArea } from '../../ui/scene/CameraRig';
import type { BeatSeat } from '../scene/beatStage';
import type { TablePin, TableShip } from '../scene/TableCanvas';
import type { ShipTypeId } from '../../v07/game';
import type { Board } from '../session/board';
import type { HumanRequest } from '../session/gameSession';

// One decision on the 3D table is a "step" (investment, role deployment, ...). A step hook takes
// the shared environment and returns what it adds to the one table that stays mounted: pins,
// 3D props, the bottom bar, an overlay, where the camera looks, and how ships can be clicked.

export interface StageEnv {
  readonly request: HumanRequest;
  readonly board: Board;
  readonly seats: readonly BeatSeat[];
  readonly angles: readonly number[];
  readonly laneOf: (id: PlayerId) => number;
  readonly viewer: PlayerId;
  readonly nameOf: (id: PlayerId) => string;
  readonly submit: (action: Action) => void;
  /** What this round's own ship carries (private to the viewer; all zero before it is loaded). */
  readonly cargo?: Goods;
  /** Told the action the current choice would submit (null while it is not a legal one yet). */
  readonly onDraft?: (action: Action | null) => void;
}

export interface StageParts {
  readonly pins: readonly TablePin[];
  readonly scene: ReactNode;
  readonly bar: ReactNode;
  /**
   * The bar's chips of what a submit would seal (the chosen building, role…): kept on the bar,
   * quieted under a sealed seal, while the others decide (Table3DScreen, SealSubmit).
   */
  readonly sealedChips?: ReactNode;
  /** Cards standing above the bar (the role hand). */
  readonly dock?: ReactNode;
  readonly overlay?: ReactNode;
  /** What the camera frames; null for the whole table. */
  readonly camera: readonly FitPoint[] | null;
  /** Replaces the framing camera with another rig (the ship-bay experiment's side shots of your ship), given the room the HUD leaves; `camera` still says what is framed meanwhile. */
  readonly cameraRig?: (safe: SafeArea) => ReactNode;
  /** The camera looks along your own ship from the side (the ship-bay experiment's shots): the market pier at your berth is left out of the picture. */
  readonly sideShot?: boolean;
  /** The ship is the whole picture (picking a ship): the viewer's own plate and island badge step aside instead of lying over it. */
  readonly bareShot?: boolean;
  /** A ship stands at the viewer's dock while they decide (the ship-bay experiment: the ship is what you pick and load). */
  readonly ownShip?: boolean;
  /** Which ship type stands at the viewer's dock (the one picked, or the card being looked at). */
  readonly ownShipType?: ShipTypeId;
  /** V0.8 prototype: the dock works round the ship at the viewer's dock (its skill is being opened): TableCanvas's `works` entry. */
  readonly ownWorks?: { readonly mode: WorksMode; readonly key: string; readonly skill: boolean };
  /** Adjusts each launched ship (selectable, chosen). */
  readonly ship?: (ship: TableShip) => TableShip;
  readonly onSelectShip?: (id: ShipId) => void;
  /**
   * Dim what is not being operated (the 3D table, name plates, the market strip),
   * so the few things you can click now stand out.
   */
  readonly dim?: boolean;
  /**
   * A shot so close that the other islands are off screen: their plates and badges (which would be
   * pushed onto the screen's edge in a heap) give way to the standings, which open.
   */
  readonly closeShot?: boolean;
  /**
   * A phone's close shot: the other players' plates and badges give way as in `closeShot`, but the standings stay
   * folded (the phone has no room to keep them open, nor for a row of plates); 排行 opens them.
   */
  readonly rivalsFolded?: boolean;
}

/** "你的船" / "黑潮會的船"; with `typed` (the ship bays) the ship's own name: "黑潮會的巨鯨號". */
export function shipName(board: Board, id: ShipId, viewer: PlayerId, nameOf: (id: PlayerId) => string, typed = false): string {
  const ship = board.ships.find((s) => s.id === id);
  const owner = ship?.owner;
  const boat = typed && ship ? SHIP_TYPE_LABELS[ship.type] : t('resolve.ship.generic');
  return owner === viewer ? t('resolve.owned.mine', { thing: boat }) : t('resolve.owned.other', { owner: owner ? nameOf(owner) : '?', thing: boat });
}

/** In a close shot the player's own plate sits on the island this far (a share of its radius) toward the camera, under the build button. */
export const OWN_PLATE_REACH = 0.78;

/** In a close shot the player's own island badge moves this far (scene units) away from the camera, past the stacks' labels and clocks. */
export const OWN_BADGE_LIFT = 4.5;
