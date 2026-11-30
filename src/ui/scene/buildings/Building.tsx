import type { ThreeElements } from '@react-three/fiber';
import { useMemo } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import type { AssetId } from '../../../game';
import { goldGlowPatch, type GoldGlow } from '../goldGlow';
import { BUILDING_DESIGNS } from './designs';
import type { KitPart } from './kit';
import { SWATCHES } from './materials';
import { partArrays } from './partArrays';

/** One flat-shaded geometry for a whole model (a building, a prop): `partArrays`' triangles, ready to draw. */
export function geometryFromParts(parts: readonly KitPart[]): BufferGeometry {
  const { positions, normals, colors } = partArrays(parts);
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  return geometry;
}

/** Built once per asset and shared by every island that owns it. */
const geometryCache = new Map<AssetId, BufferGeometry>();

function geometryOf(asset: AssetId): BufferGeometry {
  const cached = geometryCache.get(asset);
  if (cached) return cached;
  const geometry = geometryFromParts(BUILDING_DESIGNS[asset].parts);
  geometryCache.set(asset, geometry);
  return geometry;
}

type BuildingProps = ThreeElements['group'] & {
  readonly asset: AssetId;
  /** The owner's color, flown on the pennant. */
  readonly color: string;
  /** While under construction: drives a gold glow shader on the walls. */
  readonly glow?: GoldGlow;
};

/** A guild's asset building, drawn from the same part list as `docs/art/buildings-blueprint.svg`. */
export function Building({ asset, color, glow, ...props }: BuildingProps) {
  const [fx, fy, fz] = BUILDING_DESIGNS[asset].flag;
  const patch = useMemo(() => (glow ? goldGlowPatch(glow) : undefined), [glow]);
  return (
    <group {...props}>
      <mesh geometry={geometryOf(asset)} castShadow receiveShadow dispose={null}>
        <meshStandardMaterial
          vertexColors
          roughness={0.8}
          {...(patch ? { onBeforeCompile: patch, customProgramCacheKey: () => 'gold-glow' } : {})}
        />
      </mesh>
      <mesh position={[fx, fy - 0.375, fz]} castShadow>
        <cylinderGeometry args={[0.03, 0.03, 0.75, 6]} />
        <meshStandardMaterial color={SWATCHES.woodDark.top} />
      </mesh>
      <mesh position={[fx + 0.24, fy - 0.15, fz]} castShadow>
        <boxGeometry args={[0.44, 0.26, 0.03]} />
        <meshStandardMaterial color={color} />
      </mesh>
    </group>
  );
}
