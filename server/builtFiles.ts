// The built scripts and styles under /assets. Their names change whenever their contents do (a hash in the name), so a
// browser may keep one for good and skip asking whether it changed: two rounds of such questions cost a returning
// player about a third of a second before the menu's code even ran.
//
// The catch (2026-11-30): a path with no file is answered with the home page and status 200 (wrangler.jsonc:
// single-page-application). While a deploy spreads, a browser can ask for a new file a moment before it is there; a
// long cache rule on /assets/* in public/_headers then made it keep the home page under the script's name for a year.
// So the Worker answers these paths itself and decides per answer: only a real file may be kept, and a missing one is
// a 404 that is never kept. Pure string and header work, so it runs (and is tested) anywhere.

const BUILT_FILES = '/assets/';
const KEEP_FOR_GOOD = 'public, max-age=31536000, immutable';
const NEVER_KEEP = 'no-store';

/** Whether `url` asks for a built file. */
export function askedForBuiltFile(url: URL): boolean {
  return url.pathname.startsWith(BUILT_FILES);
}

/**
 * `request` without the browser's "only if it changed" headers, so the file store always answers with the file itself:
 * that answer can be judged (is it a real file?) and carries the long cache to browsers still holding a short-lived copy.
 */
export function withoutConditions(request: Request): Request {
  const headers = new Headers(request.headers);
  headers.delete('if-none-match');
  headers.delete('if-modified-since');
  return new Request(request.url, { method: request.method, headers });
}

/** What to send for a built file, given what the file store answered. */
export function builtFileReply(stored: Response): Response {
  const type = stored.headers.get('content-type') ?? '';
  if (stored.status === 200 && type.startsWith('text/html')) {
    // The home page standing in for a file that is not there.
    return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': NEVER_KEEP } });
  }
  const headers = new Headers(stored.headers);
  headers.set('cache-control', stored.status === 200 && type !== '' ? KEEP_FOR_GOOD : NEVER_KEEP);
  return new Response(stored.body, { status: stored.status, statusText: stored.statusText, headers });
}

/** A built file from the file store `assets`, answered as above. */
export async function serveBuiltFile(request: Request, assets: { fetch(request: Request): Promise<Response> }): Promise<Response> {
  return builtFileReply(await assets.fetch(withoutConditions(request)));
}
