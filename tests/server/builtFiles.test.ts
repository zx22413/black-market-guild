import { describe, expect, it } from 'vitest';
import { askedForBuiltFile, builtFileReply, withoutConditions } from '../../server/builtFiles';

const YEAR = 'public, max-age=31536000, immutable';

describe('built files (/assets)', () => {
  it('knows which requests are for a built file', () => {
    expect(askedForBuiltFile(new URL('https://x.test/assets/main-abc-r2.js'))).toBe(true);
    expect(askedForBuiltFile(new URL('https://x.test/'))).toBe(false);
    expect(askedForBuiltFile(new URL('https://x.test/models/ships/whale.glb'))).toBe(false);
    expect(askedForBuiltFile(new URL('https://x.test/api/rooms'))).toBe(false);
  });

  it('lets a browser keep a real file for a year', async () => {
    const reply = builtFileReply(new Response('export {}', { status: 200, headers: { 'content-type': 'text/javascript', etag: '"a"', 'cache-control': 'public, max-age=0, must-revalidate' } }));
    expect(reply.status).toBe(200);
    expect(reply.headers.get('cache-control')).toBe(YEAR);
    expect(reply.headers.get('content-type')).toBe('text/javascript');
    expect(await reply.text()).toBe('export {}');
  });

  it('answers 404, never to be kept, when the home page came back in place of a missing file', async () => {
    const reply = builtFileReply(new Response('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': YEAR } }));
    expect(reply.status).toBe(404);
    expect(reply.headers.get('cache-control')).toBe('no-store');
    expect(reply.headers.get('content-type')).toContain('text/plain');
    expect(await reply.text()).not.toContain('<!doctype');
  });

  it('never lets anything but a full, successful answer be kept', () => {
    for (const status of [206, 301, 404, 500]) {
      const reply = builtFileReply(new Response(null, { status, headers: { 'content-type': 'text/javascript' } }));
      expect(reply.headers.get('cache-control')).toBe('no-store');
    }
    // No type at all: not known to be a real file.
    expect(builtFileReply(new Response(null, { status: 200 })).headers.get('cache-control')).toBe('no-store');
  });

  it('asks the file store for the whole file, whatever copy the browser says it holds', () => {
    const asked = withoutConditions(new Request('https://x.test/assets/a.js', { headers: { 'if-none-match': '"a"', 'if-modified-since': 'Mon, 30 Nov 2026 00:00:00 GMT', accept: '*/*' } }));
    expect(asked.headers.get('if-none-match')).toBeNull();
    expect(asked.headers.get('if-modified-since')).toBeNull();
    expect(asked.headers.get('accept')).toBe('*/*');
    expect(asked.url).toBe('https://x.test/assets/a.js');
  });
});
