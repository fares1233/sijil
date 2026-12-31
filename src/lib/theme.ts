/**
 * The theme is a cookie, not a client-only store.
 *
 * The server reads it in the locale layout and writes `data-theme` on <html>,
 * so the first paint already has the right colours: no flash, and no inline
 * script that runs before React. The toggle writes the same cookie so the
 * choice survives a reload, the same way the locale cookie works.
 */
export const THEME_COOKIE = 'SIJIL_THEME';

export type Theme = 'light' | 'dark';

export const THEMES: readonly Theme[] = ['light', 'dark'];

export function isTheme(value: string | undefined): value is Theme {
  return value === 'light' || value === 'dark';
}

/** Default is light: the app shipped light, and a dark default would surprise. */
export function parseTheme(value: string | undefined): Theme {
  return isTheme(value) ? value : 'light';
}
