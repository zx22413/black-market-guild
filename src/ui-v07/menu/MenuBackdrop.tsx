import { useEffect, useState } from 'react';
import { onDemand, useOnDemand } from '../onDemand';
import { table3DCode } from '../table3d/loadTable3D';
import type { MenuView } from './menuSeats';

// The main menu's background: the live table (MenuScene, loaded on demand like the match table),
// faded in once its models are ready. Until then, and if WebGL fails, a plain sea-colored page.
// During a launch the page dims toward the match screen's loading color as the ships sail out.

const sceneCode = onDemand(() => import('./MenuScene').then((m) => m.MenuScene));

export function MenuBackdrop({ view }: { readonly view: MenuView }) {
  const [ready, setReady] = useState(false);
  const MenuScene = useOnDemand(sceneCode);
  // A match or a lesson is next: ask for the table's code now, so it is there when that screen appears.
  const tableNext = view.stage === 'launch' || view.stage === 'tutorial';
  useEffect(() => {
    // A failure here is not lost: the match screen asks again and reports it.
    if (tableNext) table3DCode.load().catch(() => undefined);
  }, [tableNext]);
  return (
    <div className={`menu-backdrop ${ready ? 'ready' : ''}`} aria-hidden="true">
      {MenuScene && <MenuScene view={view} onReady={() => setReady(true)} />}
      {view.stage === 'launch' && <div className="menu-launch-fade" />}
    </div>
  );
}
