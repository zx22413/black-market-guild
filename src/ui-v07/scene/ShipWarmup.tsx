import { GOODS, SHIP_TYPE_IDS, V08_BUILDING_IDS } from '../../v07/game';
import { CrateModel } from './CrateModel';
import { Facility } from './Facility';
import { ShipModel } from './ships/ShipModel';

// What the table shows only once play reaches it, for EffectWarmup to compile while the table loads: one ship of each
// type (their hulls, sails and pennants, by day and on a moonless night), a crate of each good, plain, under a tarp and freshly minted, and each V0.8
// building. Without this the first ship pick compiles them all at once, a frame of a second or more right as the camera
// dives to the dock, and the dive is over before it is seen; and the first building raised loads its model and compiles
// its shaders as the camera climbs back from the ship to the table, stalling the climb.

const WARM_COLOR = '#fcf4e2';

export function ShipWarmup() {
  return (
    <>
      {SHIP_TYPE_IDS.map((type) => (
        <ShipModel key={type} type={type} color={WARM_COLOR} night={false} underway={false} />
      ))}
      {/* A moonless night swaps materials (the ghost ship's glowing rags), so each type is warmed in the dark too. */}
      {SHIP_TYPE_IDS.map((type) => (
        <ShipModel key={`${type}-night`} type={type} color={WARM_COLOR} night underway={false} />
      ))}
      {GOODS.map((good) => (
        <CrateModel key={good} good={good} />
      ))}
      <CrateModel good="wood" tarp />
      <CrateModel good="spice" minted />
      {V08_BUILDING_IDS.map((building) => (
        <Facility key={building} angle={0} building={building} color={WARM_COLOR} />
      ))}
    </>
  );
}
