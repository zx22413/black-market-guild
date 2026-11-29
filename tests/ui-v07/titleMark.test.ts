import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { CinnabarChop } from '../../src/ui-v07/skin/titleMark';

describe('CinnabarChop', () => {
  it('cuts the four Chinese characters by default', () => {
    const html = renderToStaticMarkup(h(CinnabarChop, {}));
    expect(html).toContain('暗');
    expect(html).not.toContain('CONTRA');
  });

  it('cuts CONTRA over BAY for English, with no Chinese characters', () => {
    const html = renderToStaticMarkup(h(CinnabarChop, { lang: 'en' }));
    expect(html).toContain('CONTRA');
    expect(html).toContain('BAY');
    expect(html).not.toMatch(/[一-鿿]/);
  });
});
