import { describe, expect, it } from 'vitest';
import { RELOAD_WINDOW_MS, recoverFromPreloadError, type RecoveryEnv } from '../../src/ui-v07/preloadRecovery';

function env(stored: string | null, now: number) {
  const state = { stored, reloads: 0 };
  const e: RecoveryEnv = {
    read: () => state.stored,
    write: (v) => {
      state.stored = v;
    },
    reload: () => {
      state.reloads += 1;
    },
    now: () => now,
  };
  return { state, e };
}

describe('recoverFromPreloadError', () => {
  it('reloads the first time and remembers when', () => {
    const { state, e } = env(null, 1_000_000);
    expect(recoverFromPreloadError(e)).toBe(true);
    expect(state.reloads).toBe(1);
    expect(state.stored).toBe('1000000');
  });

  it('does not reload again right after a reload (no endless loop)', () => {
    const { state, e } = env('1000000', 1_000_000 + RELOAD_WINDOW_MS - 1);
    expect(recoverFromPreloadError(e)).toBe(false);
    expect(state.reloads).toBe(0);
  });

  it('reloads again for a later deploy once the window has passed', () => {
    const { state, e } = env('1000000', 1_000_000 + RELOAD_WINDOW_MS);
    expect(recoverFromPreloadError(e)).toBe(true);
    expect(state.reloads).toBe(1);
  });

  it('ignores a garbled stored value', () => {
    const { state, e } = env('abc', 5);
    expect(recoverFromPreloadError(e)).toBe(true);
    expect(state.reloads).toBe(1);
  });
});
