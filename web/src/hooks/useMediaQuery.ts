import { useSyncExternalStore } from 'react';

/**
 * Whether a CSS media query currently matches, re-rendering when that changes.
 *
 * For the few layout decisions CSS cannot make on its own — which items a menu carries, say — and
 * that therefore have to agree with a `@media` rule in a stylesheet. Pass the same query string to
 * both, so the two can never disagree about where the breakpoint is.
 *
 * False where there is no `matchMedia`, which is the server and the unit-test environment.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => undefined;
      }
      const list = window.matchMedia(query);
      list.addEventListener('change', onChange);
      return () => {
        list.removeEventListener('change', onChange);
      };
    },
    () =>
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia(query).matches,
    () => false,
  );
}
