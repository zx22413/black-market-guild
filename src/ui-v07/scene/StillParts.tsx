import { memo, useCallback, useRef } from 'react';
import type { BuildingId, IslandId } from '../../v07/game';
import { EffectWarmup, TableReady } from '../../ui/scene/EffectWarmup';
import { PlayerIsland, TargetIsland } from '../../ui/scene/Islands';
import type { MarketShow } from '../../ui/scene/MarketIsland';
import { islandLook } from './IslandLook';
import { ShipWarmup } from './ShipWarmup';

// The table's heaviest pieces, kept from drawing again when what they show has not changed. Every change on the screen
// (a card picked, a step ending) renders the table again; without this the market town, the four islands and the
// shader warm-up's stand-ins (five ships, crates, buildings, storm and night) were all rebuilt each time, and the
// change from the cargo hand to the role pick did it twice in one frame: a stall right as the camera leaves the ship.

/** One guild's island, drawn again only when its island, buildings, colour, light or ring change. */
export const SeatIsland = memo(function SeatIsland({
  island,
  heading,
  lit,
  assets,
  color,
  angle,
  seed,
  selectable,
}: {
  readonly island: IslandId | null;
  readonly heading: number;
  readonly lit: boolean;
  readonly assets: readonly BuildingId[];
  readonly color: string;
  readonly angle: number;
  readonly seed: number;
  readonly selectable: boolean;
}) {
  return <PlayerIsland {...islandLook(island, heading, lit)} seat={{ assets, color }} angle={angle} seed={seed} selectable={selectable} />;
});

/** What the market shows, as a value: the caller builds a fresh object every render even when nothing in it changed. */
const marketKey = (show: MarketShow | undefined): string => (show ? JSON.stringify(show) : '');

/** The market island at the middle, drawn again only when what it shows changes. */
export const MarketPiece = memo(
  function MarketPiece({ seatAngles, night, show }: { readonly seatAngles: readonly number[]; readonly night: boolean; readonly show?: MarketShow }) {
    return <TargetIsland seatAngles={seatAngles} night={night} {...(show ? { show } : {})} />;
  },
  (a, b) => a.seatAngles === b.seatAngles && a.night === b.night && marketKey(a.show) === marketKey(b.show),
);

/** The shader warm-up (EffectWarmup with the ships, crates and buildings), drawn once per seat layout. */
export function TableWarmup({ seatAngles, onDone, full = true }: { readonly seatAngles: readonly number[]; readonly onDone: () => void; /** false: only the table as it stands (TableReady). */ readonly full?: boolean }) {
  // The caller's callback is a fresh function every render: hand the warm-up a steady one that calls the latest.
  const latest = useRef(onDone);
  latest.current = onDone;
  const done = useCallback(() => latest.current(), []);
  return full ? <StillWarmup seatAngles={seatAngles} onDone={done} /> : <TableReady onDone={done} />;
}

const StillWarmup = memo(function StillWarmup({ seatAngles, onDone }: { readonly seatAngles: readonly number[]; readonly onDone: () => void }) {
  return <EffectWarmup seatAngles={seatAngles} onDone={onDone} extra={<ShipWarmup />} />;
});
