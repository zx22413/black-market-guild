import { describe, expect, it } from 'vitest';
import { canCreateWebGL } from '../../src/ui-v07/webgl';
import { menuEn } from '../../src/i18n/en/menu';
import { menuZh } from '../../src/i18n/zh/menu';

describe('canCreateWebGL', () => {
  it('is true when webgl2 is available', () => {
    expect(canCreateWebGL(() => ({ getContext: (id) => (id === 'webgl2' ? {} : null) }))).toBe(true);
  });

  it('falls back to webgl 1', () => {
    expect(canCreateWebGL(() => ({ getContext: (id) => (id === 'webgl' ? {} : null) }))).toBe(true);
  });

  it('is false when no context can be made', () => {
    expect(canCreateWebGL(() => ({ getContext: () => null }))).toBe(false);
  });

  it('is false, not a throw, when making the canvas or context fails', () => {
    expect(canCreateWebGL(() => { throw new Error('no canvas'); })).toBe(false);
    expect(canCreateWebGL(() => ({ getContext: () => { throw new Error('blocked'); } }))).toBe(false);
  });
});

describe('WebGL notice copy', () => {
  it('exists in both languages and names the cure', () => {
    for (const key of ['menu.webgl.title', 'menu.webgl.text', 'menu.webgl.reload', 'menu.webgl.back'] as const) {
      expect(menuZh[key]).toBeTruthy();
      expect(menuEn[key]).toBeTruthy();
    }
    expect(menuZh['menu.webgl.text']).toContain('Chrome');
    expect(menuZh['menu.webgl.text']).toContain('硬體加速');
    expect(menuEn['menu.webgl.text']).toMatch(/Chrome/);
    expect(menuEn['menu.webgl.text']).toMatch(/hardware acceleration/);
  });
});
