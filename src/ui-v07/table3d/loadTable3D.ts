import { onDemand } from '../onDemand';

/**
 * The 3D match table's code, the heavy part of the app, loaded when a match or a lesson needs it (onDemand.ts says why
 * not with `lazy`). The menu asks for it ahead, while the ships sail out, so it is there when the match screen appears.
 */
export const table3DCode = onDemand(() => import('./Table3DScreen').then((m) => m.Table3DScreen));
