import { useGLTF } from '@react-three/drei';
import type { ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import { Cache, type Mesh, type Object3D } from 'three';

// Every kit model points at the same outside texture (Textures/colormap.png). Without the loader
// cache each model asks for it again and the browser queues those requests one after another,
// which held the menu scene back by seconds. With it, one request serves them all.
Cache.enabled = true;

const base = `${import.meta.env.BASE_URL}models/pirate-kit/`;

export const MODEL_NAMES = [
  'ship-large',
  'ship-medium',
  'ship-small',
  'ship-wreck',
  'ship-pirate-medium',
  'boat-row-small',
  'patch-grass-foliage',
  'rocks-a',
  'rocks-b',
  'rocks-sand-a',
  'rocks-sand-b',
  'palm-straight',
  'palm-bend',
  'palm-detailed-bend',
  'structure-platform-dock',
  'structure-platform-dock-small',
  'platform-planks',
  'tower-complete-large',
  'flag-high',
  'barrel',
  'crate',
  'chest',
  'cannon',
  'castle-wall',
  'castle-gate',
] as const;
export type ModelName = (typeof MODEL_NAMES)[number];

type ModelProps = ThreeElements['group'] & { readonly name: ModelName };

/** One Kenney Pirate Kit model (CC0), cloned so it can appear many times. */
export function Model({ name, ...props }: ModelProps) {
  const { scene } = useGLTF(kitModelUrl(name));
  const object = useMemo(() => {
    const clone: Object3D = scene.clone(true);
    clone.traverse((child) => {
      if ((child as Mesh).isMesh) {
        child.castShadow = true;
        child.receiveShadow = true;
      }
    });
    return clone;
  }, [scene]);
  return (
    <group {...props}>
      <primitive object={object} />
    </group>
  );
}

/** One kit model's file. */
export const kitModelUrl = (name: ModelName): string => `${base}${name}.glb`;

/** Every kit model's file, for whoever wants them loaded ahead (ui-v07's preloadModels.ts); a `Model` loads its own when drawn. */
export const KIT_MODEL_URLS: readonly string[] = MODEL_NAMES.map(kitModelUrl);
