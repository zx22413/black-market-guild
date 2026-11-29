import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Quaternion, Vector3 } from 'three';
import { perfFlags, subscribePerfFlags } from '../../ui/scene/perfFlags';
import { PHONE_FRAME_MS, UNCAPPED_FRAME_MS, WINDOW_MS, isPhone, judgeWindow, phoneDprLevels, phoneFrameMs, phoneRhythm, startState, type DprState, type PhoneRhythm } from './dprPolicy';

/** Longest frame (ms) that counts: a longer gap is a hidden tab or a scene being loaded, not drawing speed. */
const IGNORE_OVER_MS = 250;

interface Phone {
  readonly levels: readonly number[];
  state: DprState;
}

/** The phone's adaptive state, shared by every table canvas (menu and match) so the level carries over. */
const phone: Phone | null = (() => {
  if (typeof window === 'undefined') return null;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  if (!isPhone(coarse, Math.min(window.innerWidth, window.innerHeight))) return null;
  const levels = phoneDprLevels(window.devicePixelRatio || 1);
  return { levels, state: startState(levels) };
})();

/** Whether this device is a phone, whose table draws at a capped frame rate (see FrameLimiter). */
export const framesCapped = phone !== null;

/** The frame time (ms) the table is aiming at now: the phone's cap, or full speed on a desktop or when the panel lifts the cap. */
const targetFrameMs = (): number => (phone && !perfFlags.uncapped ? PHONE_FRAME_MS : UNCAPPED_FRAME_MS);

/**
 * The limiter's rhythm now. Only the steady 30fps one says how sharp the picture can be: idle frames
 * are slower on purpose, and while the camera moves the sharpness is left alone (a resize mid-move
 * is itself a hitch, and 60fps frame times would be judged against the 30fps thresholds).
 */
let rhythm: PhoneRhythm = 'active';

const listeners = new Set<() => void>();
const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  const off = subscribePerfFlags(listener);
  return () => {
    listeners.delete(listener);
    off();
  };
};

/** The ratio now wanted: the panel's forced value, else the phone's adaptive level, else react-three-fiber's usual range. */
const wanted = (): number | [number, number] => perfFlags.dprCap ?? (phone ? phone.levels[phone.state.level]! : [1, 2]);

/**
 * Pixel ratio for the table canvas: the perf panel's forced value if set, the phone's adaptive
 * level on a phone, otherwise react-three-fiber's usual range.
 */
export function useTableDpr(): number | [number, number] {
  const forced = useSyncExternalStore(subscribe, () => perfFlags.dprCap);
  const adaptive = useSyncExternalStore(subscribe, () => (phone ? phone.levels[phone.state.level]! : null));
  return forced ?? adaptive ?? [1, 2];
}

/**
 * Inside the canvas: applies a changed pixel ratio at once, and on a phone watches frame times to
 * step it down (or back up).
 *
 * Resizing the canvas clears it. If that happens through the `dpr` prop, React does it after the
 * frame was drawn but before it is shown, and the player sees one black frame (the table's labels
 * stay, the sea and islands vanish). Done here, from inside `useFrame` (which runs before the
 * frame is drawn), the same frame is drawn at the new size and nothing blank is ever shown.
 */
export function AdaptiveDpr() {
  const setDpr = useThree((s) => s.setDpr);
  useEffect(() => subscribe(() => setDpr(wanted())), [setDpr]);
  return phone ? <Watch phone={phone} /> : null;
}

function Watch({ phone: p }: { readonly phone: Phone }) {
  const sample = useRef({ total: 0, count: 0, span: 0 });
  const wasRhythm = useRef<PhoneRhythm>('active');
  useFrame((_, delta) => {
    const ms = delta * 1000;
    if (rhythm !== wasRhythm.current) {
      // Changing rhythm: what was measured so far belongs to the other one.
      wasRhythm.current = rhythm;
      sample.current = { total: 0, count: 0, span: 0 };
    }
    if (rhythm !== 'active' || ms > IGNORE_OVER_MS) return;
    const w = sample.current;
    w.total += ms;
    w.count += 1;
    w.span += ms;
    if (w.span < WINDOW_MS) return;
    const next = judgeWindow(p.state, w.total / w.count, p.levels, targetFrameMs());
    sample.current = { total: 0, count: 0, span: 0 };
    const changed = next.level !== p.state.level;
    p.state = next;
    if (changed) listeners.forEach((l) => l());
  });
  return null;
}

const WAKE_EVENTS = ['pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel', 'keydown'] as const;

/**
 * Inside a canvas whose `frameloop` is "never" (only on a phone, see `framesCapped`): draws a frame
 * on the display's own timing but no more often than the phone's cap, so the GPU idles between
 * frames. The cap is 30fps; after `IDLE_AFTER_MS` with no touch and a still camera it drops to 20fps,
 * and any touch brings 30fps back at once. While the camera moves (and `MOTION_TAIL_MS` after) it
 * draws at 60fps, so sweeps and cuts are smooth; a 120Hz screen still gets every second tick. The
 * 10% slack lets a 60Hz screen deliver every tick (or every second one) despite timer jitter.
 */
export function FrameLimiter() {
  const advance = useThree((s) => s.advance);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    let raf = 0;
    let last = -Infinity;
    let lastWake = performance.now();
    let lastMove = -Infinity;
    const seenPosition = new Vector3().copy(camera.position);
    const seenRotation = new Quaternion().copy(camera.quaternion);
    const wake = () => {
      lastWake = performance.now();
    };
    WAKE_EVENTS.forEach((e) => window.addEventListener(e, wake, { passive: true }));
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const idleFor = now - lastWake;
      const sinceMove = now - lastMove;
      rhythm = perfFlags.uncapped ? 'active' : phoneRhythm(idleFor, sinceMove);
      if (now - last < (perfFlags.uncapped ? 0 : phoneFrameMs(idleFor, sinceMove) * 0.9)) return;
      last = now;
      // With frameloop "never" r3f reads the timestamp as seconds (rAF gives ms): ms here ran everything 1000x fast.
      advance(now / 1000);
      if (!camera.position.equals(seenPosition) || !camera.quaternion.equals(seenRotation)) {
        seenPosition.copy(camera.position);
        seenRotation.copy(camera.quaternion);
        lastWake = now;
        lastMove = now;
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      rhythm = 'active';
      WAKE_EVENTS.forEach((e) => window.removeEventListener(e, wake));
    };
  }, [advance, camera]);
  return null;
}
