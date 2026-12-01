// Whether this browser can draw the 3D table at all. Hardware acceleration switched off, old devices and some in-app
// browsers cannot create a WebGL context; asking first lets the screen explain that instead of breaking.

export type CanvasFactory = () => { getContext: (id: string) => unknown };

const browserCanvas: CanvasFactory = () => document.createElement('canvas');

/** True when a WebGL context can be made. Never throws: a factory or context that fails counts as "no". */
export function canCreateWebGL(make: CanvasFactory = browserCanvas): boolean {
  try {
    const canvas = make();
    return Boolean(canvas.getContext('webgl2') ?? canvas.getContext('webgl'));
  } catch {
    return false;
  }
}

let known: boolean | undefined;

/** The answer for this page, asked once (a canvas context is not free to make). */
export function webglSupported(): boolean {
  known ??= canCreateWebGL();
  return known;
}
