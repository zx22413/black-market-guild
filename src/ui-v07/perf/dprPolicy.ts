// How sharp the 3D table is drawn on a phone. Measured on an iPhone 16 Pro Max in the LINE
// browser: the table is fill-rate bound, 2x ran ~30fps, 1.5x ~40fps and 1x ~54fps, while cutting
// draw calls or the sea's CPU work changed nothing. So a phone starts at 1.5x and steps down when
// frames run long, then tries a sharper level again after a stretch of easy frames (the stretch
// doubles each time the attempt fails, up to 80s); a desktop keeps the default and never goes through here.

/** Pixel ratios a phone may use, sharpest last; none above what the screen has. */
export function phoneDprLevels(deviceDpr: number): readonly number[] {
  const all = [1, 1.25, 1.5];
  const fitting = all.filter((l) => l <= deviceDpr);
  return fitting.length > 0 ? fitting : [1];
}

/** A phone: touch first and a short side of a tablet or less. */
export function isPhone(coarsePointer: boolean, shortSide: number): boolean {
  return coarsePointer && shortSide <= 820;
}

/** Average frame time (ms) above which the picture is too slow: about 45fps (at the uncapped 60fps target). */
export const SLOW_MS = 22;
/** Average frame time (ms) at or below which there is room to be sharper again: about 57fps (at the uncapped 60fps target). */
export const FAST_MS = 17.5;
/** The frame time (ms) SLOW_MS and FAST_MS were set for: 60fps. */
export const UNCAPPED_FRAME_MS = 1000 / 60;
/**
 * A phone draws at most 30fps (33ms a frame): it runs the GPU half as hard, which keeps it much
 * cooler, and the table (a slow-moving board) hardly looks different. The verdict thresholds above
 * scale with the frame time being aimed at, so a phone that holds 30fps counts as "fast".
 */
export const PHONE_FRAME_MS = 1000 / 30;
/** A phone left alone this long (no touch, camera still) drops to its idle frame rate. */
export const IDLE_AFTER_MS = 2000;
/** Idle frame time (ms): 20fps. Most of a match is spent waiting for a decision, so this is where the heat goes. */
export const IDLE_FRAME_MS = 1000 / 20;

/**
 * Frame time (ms) while the camera moves: 60fps. A sweep, a dive to a ship or a cut drawn at 30fps
 * moves twice as far each frame and reads as a stutter (playtest 2026-11-29: phone camera moves
 * were the worst of three devices), so the cap is lifted for the move only; a still table stays cool.
 */
export const MOTION_FRAME_MS = 1000 / 60;
/** How long after the camera's last move it keeps the motion rhythm, so a move that eases out or pauses for a beat is not cut back to 30fps halfway. */
export const MOTION_TAIL_MS = 400;

export type PhoneRhythm = 'motion' | 'active' | 'idle';

/** Which rhythm a phone draws in, `idleMs` after the last touch or camera move and `sinceMoveMs` after the camera last moved. */
export function phoneRhythm(idleMs: number, sinceMoveMs: number = Infinity): PhoneRhythm {
  if (sinceMoveMs < MOTION_TAIL_MS) return 'motion';
  return idleMs >= IDLE_AFTER_MS ? 'idle' : 'active';
}

const RHYTHM_FRAME_MS: Readonly<Record<PhoneRhythm, number>> = { motion: MOTION_FRAME_MS, active: PHONE_FRAME_MS, idle: IDLE_FRAME_MS };

/** The frame time a phone aims at: 60fps while the camera moves, else 30fps, else 20fps after `idleMs` without touch or camera movement. */
export const phoneFrameMs = (idleMs: number, sinceMoveMs: number = Infinity): number => RHYTHM_FRAME_MS[phoneRhythm(idleMs, sinceMoveMs)];
/** How long one verdict looks at the frames, in ms. */
export const WINDOW_MS = 2000;
/** Good windows in a row before stepping up (10s of headroom), when no step up has had to be undone. */
export const GOOD_WINDOWS = 5;
/** The most good windows ever asked for (80s): a level is never given up on for good. */
export const MAX_GOOD_WINDOWS = 40;

/** Good windows in a row asked for before the next step up: doubles with each step up that had to be undone. */
export const goodWindowsFor = (flips: number): number => Math.min(MAX_GOOD_WINDOWS, GOOD_WINDOWS * 2 ** flips);

export interface DprState {
  readonly level: number;
  readonly good: number;
  /** Steps up that were followed by a step down. */
  readonly flips: number;
  /** Whether the last move was a step up (the next step down then counts as a flip). */
  readonly climbed: boolean;
}

export const startState = (levels: readonly number[]): DprState => ({ level: levels.length - 1, good: 0, flips: 0, climbed: false });

/** One verdict from a window's average frame time: step down when slow, up after enough good windows. `frameMs` is the frame time being aimed at. */
export function judgeWindow(state: DprState, avgMs: number, levels: readonly number[], frameMs: number = UNCAPPED_FRAME_MS): DprState {
  const scale = frameMs / UNCAPPED_FRAME_MS;
  if (avgMs > SLOW_MS * scale) {
    if (state.level === 0) return { ...state, good: 0 };
    return { level: state.level - 1, good: 0, flips: state.climbed ? state.flips + 1 : state.flips, climbed: false };
  }
  if (avgMs <= FAST_MS * scale && state.level < levels.length - 1) {
    const good = state.good + 1;
    return good >= goodWindowsFor(state.flips) ? { ...state, level: state.level + 1, good: 0, climbed: true } : { ...state, good };
  }
  return { ...state, good: 0 };
}
