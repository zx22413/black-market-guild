import { describe, expect, it } from 'vitest';
import { resumeQuietly, suspendQuietly } from '../../src/ui-v07/audio/safeAudio';

const failing = (): Promise<void> => Promise.reject(new DOMException('Failed to start the audio device', 'NotAllowedError'));

describe('safeAudio', () => {
  it('reports a running context as running', async () => {
    expect(await resumeQuietly({ resume: () => Promise.resolve(), suspend: () => Promise.resolve() })).toBe(true);
  });

  it('gives up quietly when the device will not start', async () => {
    expect(await resumeQuietly({ resume: failing, suspend: () => Promise.resolve() })).toBe(false);
  });

  it('gives up quietly when the device will not pause', async () => {
    await expect(suspendQuietly({ resume: () => Promise.resolve(), suspend: failing })).resolves.toBeUndefined();
  });
});
