import { describe, expect, it } from 'vitest';
import { onDemand } from '../../src/ui-v07/onDemand';

describe('onDemand', () => {
  it('asks once however often it is called, and hands the result out at once after it arrived', async () => {
    let asked = 0;
    const code = onDemand(async () => {
      asked += 1;
      return 'scene';
    });
    expect(asked).toBe(0);
    expect(code.peek()).toBeUndefined();
    const [a, b] = [code.load(), code.load()];
    expect(asked).toBe(1);
    expect(code.peek()).toBeUndefined();
    expect(await a).toBe('scene');
    expect(await b).toBe('scene');
    expect(code.peek()).toBe('scene');
    await code.load();
    expect(asked).toBe(1);
  });

  it('forgets a failed load, so the next call asks again', async () => {
    let asked = 0;
    const code = onDemand(async () => {
      asked += 1;
      if (asked === 1) throw new Error('offline');
      return 'scene';
    });
    await expect(code.load()).rejects.toThrow('offline');
    expect(code.peek()).toBeUndefined();
    expect(await code.load()).toBe('scene');
    expect(asked).toBe(2);
    expect(code.peek()).toBe('scene');
  });

  it('gives everyone who asked during a failing load the same failure', async () => {
    const code = onDemand<string>(() => Promise.reject(new Error('offline')));
    const [a, b] = [code.load(), code.load()];
    await expect(a).rejects.toThrow('offline');
    await expect(b).rejects.toThrow('offline');
  });
});
