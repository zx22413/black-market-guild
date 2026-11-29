// English link previews. Reddit, itch, Discord and Facebook read the static home page without running scripts, so the
// page's own language switch (src/ui-v07/i18n) cannot help them: a link that asks for English (`?lang=en`) gets the
// English tags and the English card from the Worker instead. Pure string work, so it runs (and is tested) anywhere.

const ORIGIN = 'https://contrabay.lbdog.uk';

const ENGLISH = {
  title: 'Contrabay',
  description:
    'Who guards? Who raids? Will you make port? A sailing trade game for 4 where everyone secretly bets on the same dice. Play solo against bots or with friends: free, no sign-up, right in your browser.',
  siteName: 'Contrabay',
  ogTitle: 'Contrabay | Who guards? Who raids?',
  ogDescription: 'Everyone schemes. The dice decide. A secret-bet sailing trade game, solo against bots or with friends. Free, no sign-up.',
  image: `${ORIGIN}/og-card-en.jpg`,
  imageAlt: 'A fleet sails into Bazaar Port. The card reads: Who guards? Who raids? Will you make port?',
  locale: 'en_US',
  url: `${ORIGIN}/?lang=en`,
} as const;

const escapeAttribute = (value: string): string => value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** `html` with the `content` of the `<meta name|property="key">` tag replaced; unchanged when the page has no such tag. */
function setMeta(html: string, key: string, content: string): string {
  const pattern = new RegExp(`(<meta (?:name|property)="${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}" content=")[^"]*(")`);
  return html.replace(pattern, (_whole, before: string, after: string) => `${before}${escapeAttribute(content)}${after}`);
}

/** The home page `html` with its language, title and preview tags in English. */
export function englishPage(html: string): string {
  const cut = html.indexOf('</head>');
  if (cut < 0) return html;
  let head = html.slice(0, cut);
  head = head.replace(/<html lang="[^"]*"/, '<html lang="en"').replace(/<title>[^<]*<\/title>/, `<title>${ENGLISH.title}</title>`);
  head = setMeta(head, 'description', ENGLISH.description);
  head = setMeta(head, 'og:site_name', ENGLISH.siteName);
  head = setMeta(head, 'og:title', ENGLISH.ogTitle);
  head = setMeta(head, 'og:description', ENGLISH.ogDescription);
  head = setMeta(head, 'og:url', ENGLISH.url);
  head = setMeta(head, 'og:image', ENGLISH.image);
  head = setMeta(head, 'og:image:alt', ENGLISH.imageAlt);
  head = setMeta(head, 'og:locale', ENGLISH.locale);
  return head + html.slice(cut);
}

/** Whether `url` is the home page asked for in English. Only the exact `?lang=en` counts. */
export function wantsEnglish(url: URL): boolean {
  return (url.pathname === '/' || url.pathname === '/index.html') && url.searchParams.get('lang') === 'en';
}

/**
 * The English home page for a request that asks for it, or null to let the static assets answer as before (any other
 * request, or the page could not be read).
 */
export async function servePage(request: Request, assets: { fetch(request: Request): Promise<Response> }): Promise<Response | null> {
  if (request.method !== 'GET' || !wantsEnglish(new URL(request.url))) return null;
  const page = await assets.fetch(new Request(new URL('/index.html', request.url).toString()));
  if (!page.ok) return null;
  const headers = new Headers(page.headers);
  headers.set('content-type', 'text/html; charset=utf-8');
  headers.set('cache-control', 'public, max-age=300');
  headers.delete('content-length');
  headers.delete('etag');
  return new Response(englishPage(await page.text()), { status: 200, headers });
}
