import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { Suspense, useMemo, useRef, type ReactNode } from 'react';
import { Scene, type Camera, type WebGLRenderer } from 'three';
import { BuildSite } from './BuildSite';
import { Clouds } from './Clouds';
import { SinkEffect } from './Effects';
import { GoldRush } from './GoldRush';
import type { Vec3 } from './layout';
import { OffstageContext } from './liveFrame';
import { Night } from './Night';
import { PigeonFlight } from './PigeonFlight';
import { RecruitEnvelope, RecruitHandshake, RecruitScroll } from './RecruitProps';
import { SeaFog } from './SeaFog';
import { Storm } from './Storm';
import { Wind } from './Wind';

const ORIGIN: Vec3 = [0, 0, 0];
const RUN_MS = 2000;
/** Frames between compile passes, so no single frame does all of them. */
const PASS_GAP = 2;

/**
 * Compiles, while the table loads, the shaders the table would otherwise compile in the middle
 * of play, stalling a frame each time:
 * - the one-off effects: a building going up, the recruitment props, the carrier pigeon, a ship
 *   sinking, and the weather (clouds, wind, sea fog, gold rush);
 * - the whole table again under the storm's and the moonless night's extra lights: every lit
 *   material needs its own program for each number of lights, so without this the first storm or
 *   night would recompile every island, building and ship at once.
 *
 * One copy of each effect stands in a scene that is never drawn, with its per-frame work off (see
 * `useLiveFrame`). They stay mounted: disposing their materials would free the programs again.
 * `extra` adds more to that scene: things a table shows only later (V0.7's ship models and cargo
 * crates, which first appear when the camera dives to the ship pick and would stall that flight).
 */
export function EffectWarmup({ seatAngles, onDone, extra }: { readonly seatAngles: readonly number[]; readonly onDone: () => void; readonly extra?: ReactNode }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const stages = useMemo(() => ({ effects: new Scene(), storm: new Scene(), night: new Scene() }), []);
  const offstage = (children: ReactNode, stage: Scene) =>
    createPortal(
      <OffstageContext.Provider value>{children}</OffstageContext.Provider>,
      stage,
    );
  // One boundary for all of it: the passes only start once every stage has loaded.
  return (
    <Suspense fallback={null}>
      {offstage(
        <>
          <BuildSite asset="shipyard" color="#ffffff" position={ORIGIN} scale={1} animate />
          <RecruitScroll position={ORIGIN} mode="tear" duration={RUN_MS} />
          <RecruitEnvelope position={ORIGIN} duration={RUN_MS} />
          <RecruitHandshake position={ORIGIN} ground={ORIGIN} colors={['#ffffff', '#000000']} duration={RUN_MS} />
          <PigeonFlight from={ORIGIN} to={[10, 0, 0]} at={0} duration={RUN_MS} color="#ffffff" />
          <SinkEffect position={ORIGIN} />
          <Clouds amount={1} />
          <Wind />
          <SeaFog />
          <GoldRush />
          {extra}
        </>,
        stages.effects,
      )}
      {offstage(<Storm seatAngles={seatAngles} />, stages.storm)}
      {offstage(<Night seatAngles={seatAngles} />, stages.night)}
      <CompilePasses
        gl={gl}
        scene={scene}
        camera={camera}
        passes={[[stages.effects], [stages.effects, stages.storm], [stages.effects, stages.night]]}
        onDone={onDone}
      />
    </Suspense>
  );
}

/**
 * The warm-up without the extras: reports as soon as the table has been drawn once. For a table
 * that will never show the effects, the weather or the ships (the main menu's), where warming them
 * would only delay it. That first drawing compiles every shader the table uses, so a compile pass
 * after it only made the table wait a few more frames for nothing.
 */
export function TableReady({ onDone }: { readonly onDone: () => void }) {
  const frames = useRef(0);
  const done = useRef(onDone);
  done.current = onDone;
  useFrame(() => {
    frames.current += 1;
    // This runs before each frame is drawn: on the second one the first is on screen.
    if (frames.current === 2) done.current();
  });
  return null;
}

interface CompilePassesProps {
  readonly gl: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: Camera;
  /** Each pass compiles the table together with these stages, under the lights they bring. */
  readonly passes: readonly (readonly Scene[])[];
  /** Called once every pass has finished compiling, failed passes included. */
  readonly onDone: () => void;
}

/**
 * Runs one pass every few frames, then reports when all of them have finished linking. A pass hangs its stages into the table's scene, compiles it
 * all with the table's fog and lights plus any the stages carry, and takes them out again; this
 * happens before the frame is drawn, so they never show.
 */
function CompilePasses({ gl, scene, camera, passes, onDone }: CompilePassesProps) {
  const frames = useRef(0);
  const pending = useRef<Promise<unknown>[]>([]);
  const done = useRef(onDone);
  done.current = onDone;
  useFrame(() => {
    frames.current += 1;
    if (frames.current % PASS_GAP !== 0) return;
    const index = frames.current / PASS_GAP - 1;
    const pass = passes[index];
    if (!pass) return;
    pass.forEach((stage) => scene.add(stage));
    // The lights are read now; only the linking finishes in the background.
    pending.current.push(gl.compileAsync(scene, camera).catch((error: unknown) => console.warn('Shader warm-up failed', error)));
    pass.forEach((stage) => scene.remove(stage));
    if (index === passes.length - 1) void Promise.all(pending.current).then(() => done.current());
  });
  return null;
}
