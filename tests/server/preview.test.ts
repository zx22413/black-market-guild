import { describe, expect, it } from 'vitest';
import indexHtml from '../../index.html?raw';
import { englishPage, servePage, wantsEnglish } from '../../server/preview';

// Link previews (Reddit, itch, Discord, Facebook) read the static page without running scripts, so a link that asks for
// English (`?lang=en`) has to get English tags and the English card from the server.

const CJK = /[　-〿一-鿿＀-￯]/;
const head = (html: string): string => html.slice(0, html.indexOf('</head>'));
const tag = (html: string, key: string): string => new RegExp(`<meta (?:name|property)="${key}" content="([^"]*)"`).exec(html)?.[1] ?? '';

describe('wantsEnglish', () => {
  it('is true for the home page asked in English, however the rest of the query looks', () => {
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/?lang=en'))).toBe(true);
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/?src=reddit&lang=en'))).toBe(true);
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/index.html?lang=en'))).toBe(true);
  });

  it('is false for everything else', () => {
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/'))).toBe(false);
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/?lang=zh'))).toBe(false);
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/?lang=EN'))).toBe(false);
    expect(wantsEnglish(new URL('https://contrabay.lbdog.uk/stats.html?lang=en'))).toBe(false);
  });
});

describe('englishPage', () => {
  const en = englishPage(indexHtml);

  it('swaps every preview tag for English and points at the English card', () => {
    expect(en).toContain('<html lang="en">');
    expect(en).toContain('<title>Contrabay</title>');
    expect(tag(en, 'description')).toMatch(/^Who guards\? Who raids\?/);
    expect(tag(en, 'og:site_name')).toBe('Contrabay');
    expect(tag(en, 'og:title')).toBe('Contrabay | Who guards? Who raids?');
    expect(tag(en, 'og:description')).toMatch(/^Everyone schemes\. The dice decide\./);
    expect(tag(en, 'og:image')).toBe('https://contrabay.lbdog.uk/og-card-en.jpg');
    expect(tag(en, 'og:image:alt')).toContain('Who guards? Who raids?');
    expect(tag(en, 'og:locale')).toBe('en_US');
    expect(tag(en, 'og:url')).toBe('https://contrabay.lbdog.uk/?lang=en');
  });

  it('leaves no Chinese in the head', () => {
    expect(head(en)).not.toMatch(CJK);
  });

  it('changes only the head tags: the card size, the type and the script stay', () => {
    expect(tag(en, 'og:type')).toBe(tag(indexHtml, 'og:type'));
    expect(tag(en, 'og:image:width')).toBe('1200');
    expect(en.slice(en.indexOf('</head>'))).toBe(indexHtml.slice(indexHtml.indexOf('</head>')));
  });

  it('is the same page in Chinese when nobody asks for English', () => {
    expect(tag(indexHtml, 'og:image')).toBe('https://contrabay.lbdog.uk/og-card.jpg');
    expect(indexHtml).toContain('<html lang="zh-Hant-TW">');
  });
});

describe('servePage', () => {
  const assets = {
    fetch: async (request: Request): Promise<Response> => new Response(request.url.endsWith('/index.html') ? indexHtml : 'asset', { headers: { 'content-type': 'text/html; charset=utf-8' } }),
  };

  it('answers the home page in English for ?lang=en', async () => {
    const response = await servePage(new Request('https://contrabay.lbdog.uk/?lang=en&src=itch'), assets);
    expect(response?.headers.get('content-type')).toContain('text/html');
    const html = (await response?.text()) ?? '';
    expect(tag(html, 'og:image')).toBe('https://contrabay.lbdog.uk/og-card-en.jpg');
  });

  it('hands every other request back untouched', async () => {
    expect(await servePage(new Request('https://contrabay.lbdog.uk/'), assets)).toBeNull();
    expect(await servePage(new Request('https://contrabay.lbdog.uk/?lang=en', { method: 'POST' }), assets)).toBeNull();
  });

  it('hands the request back when the page cannot be read', async () => {
    const broken = { fetch: async () => new Response('nope', { status: 500 }) };
    expect(await servePage(new Request('https://contrabay.lbdog.uk/?lang=en'), broken)).toBeNull();
  });
});
