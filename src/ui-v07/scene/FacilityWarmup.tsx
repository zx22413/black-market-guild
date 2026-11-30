import { V08_BUILDING_IDS } from '../../v07/game';
import { BackgroundWarmup } from './BackgroundWarmup';
import { Facility } from './Facility';

// The three buildings a guild can raise with materials, loaded and compiled behind the table once it is up. Without
// this the first building raised loads its model and compiles its shaders as the camera climbs back from the ship to
// the table, stalling the climb. They used to be warmed before the table showed (ShipWarmup), which made every match
// wait for 0.9 MB of models that no table shows before someone has gathered the materials to build.

const WARM_COLOR = '#fcf4e2';

/** Suspends until the three models are in: render it inside its own Suspense. `lightKey`: see BackgroundWarmup. */
export function FacilityWarmup({ lightKey }: { readonly lightKey: string }) {
  return (
    <BackgroundWarmup lightKey={lightKey} name="Building">
      {V08_BUILDING_IDS.map((building) => (
        <Facility key={building} angle={0} building={building} color={WARM_COLOR} />
      ))}
    </BackgroundWarmup>
  );
}
