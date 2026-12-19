import { useCallback, useSyncExternalStore } from 'react';

/** `matchMedia` where the environment has it (browsers), null elsewhere (jsdom, SSR). */
function getMatcher(query: string): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  return window.matchMedia(query);
}

/**
 * Whether the viewport currently matches `query`, re-rendering when that
 * changes. Environments without `matchMedia` report no match, so tests and
 * non-browser renders get the default (desktop) layout unless they stub it.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const matcher = getMatcher(query);
      if (!matcher) return () => {};
      matcher.addEventListener('change', onChange);
      return () => matcher.removeEventListener('change', onChange);
    },
    [query],
  );
  return useSyncExternalStore(
    subscribe,
    () => getMatcher(query)?.matches ?? false,
    () => false,
  );
}
