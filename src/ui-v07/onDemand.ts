import { useEffect, useState } from 'react';

// Code loaded only when a screen needs it (the menu's live table, the match table), without `lazy` and `Suspense`.
// React holds back what a Suspense boundary reveals until 300 ms after it showed its fallback, so that a fallback never
// flashes by. For these screens that was a third of a second of standing still with the code already there.

/** Something loaded on demand. */
export interface OnDemand<T> {
  /** Asks for it (only the first call does); may be called ahead of need. A failed load is forgotten, so the next call asks again. */
  readonly load: () => Promise<T>;
  /** It, when it has already arrived. */
  readonly peek: () => T | undefined;
}

export function onDemand<T>(ask: () => Promise<T>): OnDemand<T> {
  let asked: Promise<T> | null = null;
  let arrived: { readonly value: T } | null = null;
  return {
    load: () => {
      if (asked) return asked;
      const mine = ask().then(
        (value) => {
          arrived = { value };
          return value;
        },
        (error: unknown) => {
          if (asked === mine) asked = null;
          throw error;
        },
      );
      asked = mine;
      return mine;
    },
    peek: () => arrived?.value,
  };
}

/**
 * What `source` loads, or null while it is on its way (the caller shows its own loading screen). Already arrived, it is
 * there on the first render. A failed load is thrown on render, as `lazy` would.
 */
export function useOnDemand<T>(source: OnDemand<T>): T | null {
  const [state, setState] = useState<{ readonly value: T | null; readonly error: unknown }>(() => ({ value: source.peek() ?? null, error: null }));
  useEffect(() => {
    let live = true;
    source.load().then(
      (value) => live && setState((was) => (was.value === value ? was : { value, error: null })),
      (error: unknown) => live && setState({ value: null, error: error ?? new Error('Code failed to load') }),
    );
    return () => {
      live = false;
    };
  }, [source]);
  if (state.error !== null) throw state.error;
  return state.value;
}
