import { describe, expect, it } from 'vitest';
import { paced } from '../../src/ui-v07/scene/paced';

/** A clock that only moves when told to: collects what was asked to run later. */
function fakeClock() {
  const waiting: { readonly run: () => void; readonly ms: number }[] = [];
  return {
    later: (run: () => void, ms: number) => void waiting.push({ run, ms }),
    /** Runs the oldest waiting call and returns the delay it asked for. */
    step: (): number | null => {
      const next = waiting.shift();
      if (!next) return null;
      next.run();
      return next.ms;
    },
    waiting: () => waiting.length,
  };
}

describe('paced', () => {
  it('runs nothing at once and one item per gap, in order', () => {
    const clock = fakeClock();
    const ran: string[] = [];
    paced(['a', 'b', 'c'], (item) => ran.push(item), 120, clock.later);
    expect(ran).toEqual([]);
    expect(clock.waiting()).toBe(1);
    expect(clock.step()).toBe(120);
    expect(ran).toEqual(['a']);
    expect(clock.step()).toBe(120);
    expect(clock.step()).toBe(120);
    expect(ran).toEqual(['a', 'b', 'c']);
    expect(clock.step()).toBeNull();
  });

  it('asks for nothing when there is nothing to run', () => {
    const clock = fakeClock();
    paced([], () => undefined, 120, clock.later);
    expect(clock.waiting()).toBe(0);
  });

  it('keeps going when one item throws', () => {
    const clock = fakeClock();
    const ran: string[] = [];
    paced(
      ['a', 'b'],
      (item) => {
        if (item === 'a') throw new Error('broken model');
        ran.push(item);
      },
      50,
      clock.later,
    );
    // The failure is not hidden, and the next item is already waiting.
    expect(() => clock.step()).toThrow('broken model');
    clock.step();
    expect(ran).toEqual(['b']);
  });
});
