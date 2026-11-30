import { useGLTF } from '@react-three/drei';
import { KIT_MODEL_URLS } from '../../ui/scene/Model';
import { FACILITY_MODEL_URLS } from './Facility';
import { ISLAND_MODEL_URLS } from './IslandLook';
import { paced } from './paced';
import { HULL_MODEL_URLS } from './ships/BlenderHull';
import { DOCK_WORKS_URL } from './ships/DockWorks';

// The models a match can show: every kit prop, all the islands' bases, the five hulls, the dock
// works and the three buildings. A match table asks for them all as it mounts, so none is fetched in the middle of play.
// The main menu shows only a few of them, so it loads just those, and asks for the rest a little
// at a time once it is up: a match started from the menu then finds them already loaded.

/** Time between two models while the menu is showing (ms): parsing one must not crowd its frames. */
const MENU_GAP = 120;

const urls = (): readonly string[] => [...HULL_MODEL_URLS, ...ISLAND_MODEL_URLS, ...KIT_MODEL_URLS, DOCK_WORKS_URL, ...FACILITY_MODEL_URLS];

/** `now`: ask for every model at once (a match table). `paced`: one at a time (behind the menu). */
export function preloadTableModels(pace: 'now' | 'paced'): void {
  if (pace === 'now') urls().forEach((url) => useGLTF.preload(url));
  else paced(urls(), (url) => useGLTF.preload(url), MENU_GAP, (run, ms) => void setTimeout(run, ms));
}
