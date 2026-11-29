import { describe, expect, it } from 'vitest';
import { randomId } from '../../src/ui-v07/randomId';

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('randomId', () => {
  it('uses crypto.randomUUID when the page has it', () => {
    expect(randomId({ randomUUID: () => '11111111-1111-4111-8111-111111111111', getRandomValues: crypto.getRandomValues.bind(crypto) })).toBe(
      '11111111-1111-4111-8111-111111111111',
    );
  });

  it('falls back to getRandomValues on an insecure page (LAN address over http)', () => {
    const insecure = { getRandomValues: crypto.getRandomValues.bind(crypto) };
    const a = randomId(insecure);
    const b = randomId(insecure);
    expect(a).toMatch(UUID_V4);
    expect(b).toMatch(UUID_V4);
    expect(a).not.toBe(b);
  });

  it('sets the version and variant bits even from all-ones bytes', () => {
    const ones = { getRandomValues: <T extends ArrayBufferView | null>(array: T): T => (new Uint8Array(array!.buffer).fill(0xff), array) };
    expect(randomId(ones)).toBe('ffffffff-ffff-4fff-bfff-ffffffffffff');
  });
});
