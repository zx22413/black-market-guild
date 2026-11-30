import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Scene } from 'three';
import { OffstageContext } from '../../ui/scene/liveFrame';

// Shaders compiled behind a table that is already up, for things a match shows only later (a ship's skill, a building
// raised with materials). EffectWarmup does this before the table shows; whatever is warmed here does not hold the
// table back.
//
// `children` stand in a scene that is never drawn, with their per-frame work off, and stay mounted: disposing their
// materials would free the programs again. Every lit material needs its own program for each number of lights, and the
// table's lights change with the islands and the weather (a moonless night hangs a lantern at every dock and lights
// the landmarks' beacons), so they are compiled again under the table's own lights whenever those change (`lightKey`).

/** Frames to wait after loading before compiling, so the first frames of the table are not the ones that pay. */
const SETTLE_FRAMES = 30;

/**
 * Compiles `children` under the table's lights, once they have loaded and again whenever `lightKey` changes. Render it
 * (or whatever loads the models around it) inside its own Suspense so the table never waits for it. `name` goes in the
 * warning when a pass fails.
 */
export function BackgroundWarmup({ lightKey, name, children }: { readonly lightKey: string; readonly name: string; readonly children: ReactNode }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const stage = useMemo(() => new Scene(), []);
  // Frames since the lights last changed; the pass runs once they have settled (the new weather's lights are in).
  const frames = useRef(0);
  useEffect(() => {
    frames.current = 0;
  }, [lightKey]);
  useFrame(() => {
    frames.current += 1;
    if (frames.current !== SETTLE_FRAMES) return;
    scene.add(stage);
    // The lights are read now; only the linking finishes in the background.
    gl.compileAsync(scene, camera).catch((error: unknown) => console.warn(`${name} warm-up failed`, error));
    scene.remove(stage);
  });
  return createPortal(<OffstageContext.Provider value>{children}</OffstageContext.Provider>, stage);
}
