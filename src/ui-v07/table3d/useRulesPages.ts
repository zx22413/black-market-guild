import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';

// Pagination for a chapter of the rule book that runs longer than one spread. The chapter's list is
// laid out in CSS columns of a fixed height (rulesBook.css), so what does not fit spills into more
// columns to the right; a "page" is the viewport's width of them (two columns on the spread, one on a
// phone). The viewport never scrolls by hand: the wheel, the arrow keys, a swipe or the pager's
// buttons move it one page at a time.

/** Time a wheel gesture is held to a single page (a trackpad fires dozens of events per swipe). */
const WHEEL_LOCK_MS = 700;
/** Horizontal travel that counts as a swipe, in px. */
const SWIPE_PX = 48;

export interface RulesPages {
  readonly index: number;
  readonly count: number;
  readonly flip: (by: 1 | -1) => void;
}

/** Where a page sits inside a chapter's viewport: the viewport's width plus the gap between the columns. */
export function pageOffset(el: HTMLElement, page: number): number {
  const list = el.firstElementChild;
  const gap = list ? Number.parseFloat(getComputedStyle(list).columnGap) : 0;
  return page * (el.clientWidth + (Number.isFinite(gap) ? gap : 0));
}

/** Asked before a page flips (from, to): the book starts its turning leaf and may refuse while one is under way. */
export type BeforeFlip = (from: number, to: number) => boolean;

export function useRulesPages(viewport: RefObject<HTMLDivElement | null>, chapter: string, beforeFlip: BeforeFlip): RulesPages {
  const before = useRef(beforeFlip);
  before.current = beforeFlip;
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(1);
  const state = useRef({ index: 0, count: 1 });
  state.current = { index, count };

  /** Distance from one page to the next: the viewport's width plus the gap between the columns. */
  const stepOf = (el: HTMLElement): number => {
    const list = el.firstElementChild;
    const gap = list ? Number.parseFloat(getComputedStyle(list).columnGap) : 0;
    return el.clientWidth + (Number.isFinite(gap) ? gap : 0);
  };

  const measure = useCallback(() => {
    const el = viewport.current;
    if (!el || el.clientWidth === 0) return;
    const step = stepOf(el);
    const gap = step - el.clientWidth;
    const pages = Math.max(1, Math.ceil((el.scrollWidth + gap) / step - 0.02));
    const at = Math.min(state.current.index, pages - 1);
    setCount(pages);
    setIndex(at);
    // The box changed under the page being shown (a resize): stay on it, without a slide.
    el.scrollTo({ left: at * step, behavior: 'instant' });
  }, [viewport]);

  const flip = useCallback((by: 1 | -1) => {
    const { index: at, count: total } = state.current;
    const next = Math.max(0, Math.min(total - 1, at + by));
    if (next !== at && before.current(at, next)) setIndex(next);
  }, []);

  // A new chapter starts on its first page.
  useEffect(() => {
    setIndex(0);
    viewport.current?.scrollTo({ left: 0, behavior: 'instant' });
  }, [chapter, viewport]);

  // Re-count whenever the text or the box changes (fonts loading, a resize, a language switch).
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    measure();
    const sizes = new ResizeObserver(measure);
    sizes.observe(el);
    if (el.firstElementChild) sizes.observe(el.firstElementChild);
    const mutations = new MutationObserver(measure);
    mutations.observe(el, { childList: true, subtree: true, characterData: true });
    return () => {
      sizes.disconnect();
      mutations.disconnect();
    };
  }, [viewport, chapter, measure]);

  // Show the page the index names, at once: the turning leaf covers the change (RulesPageTurn).
  useEffect(() => {
    const el = viewport.current;
    if (el) el.scrollTo({ left: pageOffset(el, index), behavior: 'instant' });
  }, [index, count, viewport]);

  // Wheel, swipe and keys.
  useEffect(() => {
    const el = viewport.current;
    if (!el) return;
    let lockedUntil = 0;
    const onWheel = (e: WheelEvent) => {
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (delta === 0) return;
      e.preventDefault();
      const now = performance.now();
      if (now < lockedUntil) return;
      lockedUntil = now + WHEEL_LOCK_MS;
      flip(delta > 0 ? 1 : -1);
    };
    let startX = 0;
    let startY = 0;
    const onTouchStart = (e: TouchEvent) => {
      startX = e.touches[0]?.clientX ?? 0;
      startY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const touch = e.changedTouches[0];
      if (!touch) return;
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (Math.abs(dx) >= SWIPE_PX && Math.abs(dx) > Math.abs(dy)) flip(dx < 0 ? 1 : -1);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') flip(1);
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') flip(-1);
      else return;
      e.preventDefault();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    el.addEventListener('touchstart', onTouchStart, { passive: true });
    el.addEventListener('touchend', onTouchEnd, { passive: true });
    document.addEventListener('keydown', onKey);
    return () => {
      el.removeEventListener('wheel', onWheel);
      el.removeEventListener('touchstart', onTouchStart);
      el.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('keydown', onKey);
    };
  }, [viewport, flip]);

  return { index, count, flip };
}
