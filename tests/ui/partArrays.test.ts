import { Color } from 'three';
import { describe, expect, it } from 'vitest';
import { BUILDING_DESIGNS } from '../../src/ui/scene/buildings/designs';
import type { KitPart } from '../../src/ui/scene/buildings/kit';
import { LANDMARK_DESIGNS } from '../../src/ui/scene/buildings/landmarks';
import { SWATCHES, type Mat } from '../../src/ui/scene/buildings/materials';
import { partArrays } from '../../src/ui/scene/buildings/partArrays';
import { partFaces } from '../../src/ui/scene/buildings/polyhedra';

/** The way the arrays were built before partArrays: one value pushed at a time, colors parsed for every face. */
function reference(parts: readonly KitPart[]) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const [top, bottom, mixed] = [new Color(), new Color(), new Color()];
  for (const face of parts.flatMap(partFaces)) {
    const swatch = SWATCHES[face.mat as Mat];
    top.set(swatch.top);
    bottom.set(swatch.bottom);
    for (let i = 1; i < face.points.length - 1; i++) {
      for (const p of [face.points[0]!, face.points[i]!, face.points[i + 1]!]) {
        const [low, high] = face.span;
        mixed.copy(bottom).lerp(top, high - low > 1e-6 ? (p[1] - low) / (high - low) : 1);
        positions.push(...p);
        normals.push(...face.normal);
        colors.push(mixed.r, mixed.g, mixed.b);
      }
    }
  }
  return { positions: new Float32Array(positions), normals: new Float32Array(normals), colors: new Float32Array(colors) };
}

const DESIGNS: readonly (readonly [string, readonly KitPart[]])[] = [
  ...Object.entries(BUILDING_DESIGNS).map(([id, d]) => [`building ${id}`, d.parts] as const),
  ...Object.entries(LANDMARK_DESIGNS).map(([id, d]) => [`landmark ${id}`, d.parts as readonly KitPart[]] as const),
];

describe('partArrays', () => {
  it.each(DESIGNS)('gives the same triangles, normals and colors as before for %s', (_, parts) => {
    const got = partArrays(parts);
    const want = reference(parts);
    expect(got.positions.length).toBeGreaterThan(0);
    expect(got.positions).toEqual(want.positions);
    expect(got.normals).toEqual(want.normals);
    expect(got.colors).toEqual(want.colors);
  });

  it('gives empty arrays for no parts', () => {
    const got = partArrays([]);
    expect([got.positions.length, got.normals.length, got.colors.length]).toEqual([0, 0, 0]);
  });

  it('is the same on a second call (the cached colors are not changed by a call)', () => {
    const parts = DESIGNS[0]![1];
    expect(partArrays(parts).colors).toEqual(partArrays(parts).colors);
  });
});
