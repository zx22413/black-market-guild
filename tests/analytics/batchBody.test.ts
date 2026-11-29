import { describe, expect, it } from 'vitest';
import { checkBatch } from '../../src/analytics/events';
import { batchBody } from '../../src/ui-v07/analytics/track';

// What the browser sends is what the server accepts: the language the page is in rides along with every batch.

describe('batchBody', () => {
  it('carries the id, the page language and the events, and the server reads them back', () => {
    const now = Date.now();
    const body = batchBody('abcdef12-3456', 'en', [{ name: 'visit', at: now, data: { device: 'phone' } }]);
    const batch = checkBatch(JSON.parse(body), now);
    expect(batch?.client).toBe('abcdef12-3456');
    expect(batch?.lang).toBe('en');
    expect(batch?.events).toHaveLength(1);
  });
});
