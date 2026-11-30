import { useEffect, useState } from 'react';
import type { MenuView } from './menuSeats';

// The main menu's background: the live table (MenuScene, loaded on demand like the match table),
// faded in once its models are ready. Until then, and if WebGL fails, a plain sea-colored page.
// During a launch the page dims toward the match screen's loading color as the ships sail out.

type Scene = typeof import('./MenuScene').MenuScene;

/**
 * The scene's code, asked for once. Not `lazy` with `Suspense`: React holds back what a Suspense
 * boundary reveals until 300 ms after it showed its fallback, so that a fallback never flashes by.
 * This one's fallback is nothing at all, and the scene sat idle for that third of a second with
 * its models already loaded.
 */
let sceneCode: Promise<Scene> | null = null;
const loadScene = (): Promise<Scene> => (sceneCode ??= import('./MenuScene').then((m) => m.MenuScene));

/** The scene once its code has arrived (null until then). A failed load is thrown on render, as `lazy` would. */
function useMenuScene(): Scene | null {
  const [loaded, setLoaded] = useState<{ readonly scene: Scene | null; readonly error: unknown }>({ scene: null, error: null });
  useEffect(() => {
    let live = true;
    loadScene().then(
      (scene) => live && setLoaded({ scene, error: null }),
      (error: unknown) => {
        // Let the next menu try again instead of keeping the failure.
        sceneCode = null;
        if (live) setLoaded({ scene: null, error: error ?? new Error('The menu scene failed to load') });
      },
    );
    return () => {
      live = false;
    };
  }, []);
  if (loaded.error !== null) throw loaded.error;
  return loaded.scene;
}

export function MenuBackdrop({ view }: { readonly view: MenuView }) {
  const [ready, setReady] = useState(false);
  const MenuScene = useMenuScene();
  return (
    <div className={`menu-backdrop ${ready ? 'ready' : ''}`} aria-hidden="true">
      {MenuScene && <MenuScene view={view} onReady={() => setReady(true)} />}
      {view.stage === 'launch' && <div className="menu-launch-fade" />}
    </div>
  );
}
