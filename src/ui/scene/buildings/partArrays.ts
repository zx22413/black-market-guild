import { Color } from 'three';
import type { KitPart } from './kit';
import { SWATCHES, type Mat } from './materials';
import { partFaces } from './polyhedra';

/** A model's triangles as flat arrays, three values per corner: where it is, which way its face looks, its color. */
export interface PartArrays {
  readonly positions: Float32Array;
  readonly normals: Float32Array;
  readonly colors: Float32Array;
}

type Rgb = readonly [number, number, number];

/** Each swatch's top and bottom color as the renderer wants them, worked out once: reading a color from its text is slow. */
const swatchColors = new Map<string, { readonly top: Rgb; readonly bottom: Rgb }>();

function colorsOf(mat: string): { readonly top: Rgb; readonly bottom: Rgb } {
  const cached = swatchColors.get(mat);
  if (cached) return cached;
  const swatch = SWATCHES[mat as Mat];
  const rgb = (text: string): Rgb => new Color(text).toArray() as unknown as Rgb;
  const colors = { top: rgb(swatch.top), bottom: rgb(swatch.bottom) };
  swatchColors.set(mat, colors);
  return colors;
}

/**
 * The flat-shaded triangles of a whole model (a building, a prop). Vertex colors fade each solid from its swatch's
 * top color to its bottom color, the way Kenney's colormap gradients do.
 *
 * The triangles are counted first and written straight into arrays of the right size. Pushing one value at a time
 * onto growing lists and reading each face's colors from text took most of the time the table needs to appear.
 */
export function partArrays(parts: readonly KitPart[]): PartArrays {
  const faces = parts.map(partFaces);
  let corners = 0;
  for (const list of faces) for (const face of list) corners += Math.max(0, face.points.length - 2) * 3;
  const positions = new Float32Array(corners * 3);
  const normals = new Float32Array(corners * 3);
  const colors = new Float32Array(corners * 3);
  let at = 0;
  for (const list of faces) {
    for (const face of list) {
      const { top, bottom } = colorsOf(face.mat);
      const [low, high] = face.span;
      const height = high - low;
      const [nx, ny, nz] = face.normal;
      const first = face.points[0]!;
      for (let i = 1; i < face.points.length - 1; i++) {
        for (const p of [first, face.points[i]!, face.points[i + 1]!]) {
          const t = height > 1e-6 ? (p[1] - low) / height : 1;
          positions[at] = p[0];
          positions[at + 1] = p[1];
          positions[at + 2] = p[2];
          normals[at] = nx;
          normals[at + 1] = ny;
          normals[at + 2] = nz;
          colors[at] = bottom[0] + (top[0] - bottom[0]) * t;
          colors[at + 1] = bottom[1] + (top[1] - bottom[1]) * t;
          colors[at + 2] = bottom[2] + (top[2] - bottom[2]) * t;
          at += 3;
        }
      }
    }
  }
  return { positions, normals, colors };
}
