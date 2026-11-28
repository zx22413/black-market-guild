import { useGLTF } from '@react-three/drei';
import { createPortal, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { AdditiveBlending, DoubleSide, Scene, type BufferGeometry, type Mesh } from 'three';
import { SHIP_TYPE_IDS } from '../../v07/game';
import { OffstageContext } from '../../ui/scene/liveFrame';
import { glowTexture } from '../../ui/scene/Night';
import { blenderHullUrl } from './ships/BlenderHull';
import { DOCK_WORKS_URL } from './ships/DockWorks';
import { ShipModel } from './ships/ShipModel';
import { skillModelUrl } from './ships/skillRig';

// V0.8 prototype: what a ship skill brings to the table, loaded and compiled in the background once the table is up
// (EffectWarmup does the rest before the table shows; this would hold the table back by a few MB of models, and only a
// match with skills needs it). Without it the first skill opened loads the upgraded hull and its parts on the spot and
// compiles the dock works' shaders in the middle of the show: a frame of half a second as the staging goes up.
//
// One ship of each type with its skill open, by day and on a moonless night (lanterns lit, the ghost ship's rags
// glowing), and a stand-in for each material the dock works draw (DockWorks itself plays sounds and changes the ship
// when it runs, so it is not mounted here). They stand in a scene that is never drawn and stay mounted: disposing their
// materials would free the programs again. Every lit material needs its own program for each number of lights, and
// the table's lights change with the islands and the weather (a moonless night hangs a lantern at every dock and
// lights the landmarks' beacons), so they are compiled again under the table's own lights whenever those change
// (`lightKey`): the weather is out before the ships are loaded, so a skill opened then finds its programs ready.

const WARM_COLOR = '#fcf4e2';
/** Frames to wait after loading before compiling, so the first frames of the table are not the ones that pay. */
const SETTLE_FRAMES = 30;

const modelUrls = (): string[] => [
  ...SHIP_TYPE_IDS.map((type) => skillModelUrl(type)),
  ...SHIP_TYPE_IDS.flatMap((type) => {
    const url = blenderHullUrl(type, true);
    return url ? [url] : [];
  }),
  DOCK_WORKS_URL,
];

/**
 * Suspends until every model is in; render it inside its own Suspense so the table never waits for it. `lightKey`
 * changes whenever the table's lights may have (its weather, islands, lit islands).
 */
export function SkillWarmup({ lightKey }: { readonly lightKey: string }) {
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const stage = useMemo(() => new Scene(), []);
  // Loading them here, at the top, means the ships' own inner boundaries find them ready and draw the upgraded build.
  const loaded = useGLTF(modelUrls());
  const works = loaded[loaded.length - 1]!;
  const piece = useMemo(() => {
    let found: BufferGeometry | null = null;
    works.scene.traverse((o) => {
      if (found === null && (o as Mesh).isMesh) found = (o as Mesh).geometry;
    });
    return found as BufferGeometry | null;
  }, [works]);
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
    gl.compileAsync(scene, camera).catch((error: unknown) => console.warn('Skill warm-up failed', error));
    scene.remove(stage);
  });
  return createPortal(
    <OffstageContext.Provider value>
      {SHIP_TYPE_IDS.map((type) => (
        <ShipModel key={type} type={type} color={WARM_COLOR} night={false} underway={false} skill />
      ))}
      {SHIP_TYPE_IDS.map((type) => (
        <ShipModel key={`${type}-night`} type={type} color={WARM_COLOR} night underway={false} skill />
      ))}
      <DockWorksMaterials piece={piece} />
    </OffstageContext.Provider>,
    stage,
  );
}

/** One mesh per material DockWorks draws, with the same settings (the program depends on those, not on the shape). */
function DockWorksMaterials({ piece }: { readonly piece: BufferGeometry | null }) {
  const glow = glowTexture();
  return (
    <>
      {piece && (
        <mesh geometry={piece} castShadow receiveShadow dispose={null}>
          <meshStandardMaterial vertexColors flatShading roughness={0.85} side={DoubleSide} />
        </mesh>
      )}
      <mesh castShadow>
        <boxGeometry />
        <meshStandardMaterial color={WARM_COLOR} flatShading roughness={0.85} side={DoubleSide} />
      </mesh>
      <mesh castShadow>
        <boxGeometry />
        <meshStandardMaterial color={WARM_COLOR} flatShading roughness={0.9} />
      </mesh>
      <mesh>
        <planeGeometry />
        <meshBasicMaterial color="#f4fbfb" transparent toneMapped={false} depthWrite={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1, 8, 6]} />
        <meshStandardMaterial color="#f3ead8" flatShading roughness={1} transparent depthWrite={false} />
      </mesh>
      <mesh>
        <ringGeometry />
        <meshBasicMaterial color="#ffe6a8" transparent toneMapped={false} depthWrite={false} side={DoubleSide} />
      </mesh>
      <mesh>
        <planeGeometry />
        <meshBasicMaterial map={glow} color="#ffc865" transparent toneMapped={false} depthWrite={false} blending={AdditiveBlending} />
      </mesh>
      <sprite>
        <spriteMaterial map={glow} color="#ffd98a" transparent toneMapped={false} depthWrite={false} blending={AdditiveBlending} />
      </sprite>
    </>
  );
}
