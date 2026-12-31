'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { isTheme, THEME_COOKIE, type Theme } from '@/lib/theme';

const ONE_YEAR = 60 * 60 * 24 * 365;

/**
 * The theme that is on the page right now.
 *
 * `<html data-theme>` is the single source of truth once the document is live:
 * the server writes it from the cookie on every request, and the toggle writes
 * it on every click. The prop is only the value that request rendered with, so
 * reading the attribute (and falling back to the prop) is what keeps the toggle
 * correct when the two drift apart.
 */
function liveTheme(fallback: Theme): Theme {
  if (typeof document === 'undefined') return fallback;
  const onDocument = document.documentElement.dataset.theme;
  return isTheme(onDocument) ? onDocument : fallback;
}

/**
 * Light/dark switch for the header.
 *
 * The click flips the attribute on <html>, which repaints the whole app through
 * the CSS variables, and remembers the choice in the same cookie the server
 * reads on the next request. The component keeps the flipped value in state so
 * the icon and the label follow it without a navigation.
 */
export function ThemeToggle({ theme }: { theme: Theme }) {
  const t = useTranslations('theme');
  const [current, setCurrent] = useState<Theme>(theme);

  // Adopt whatever the document actually shows. On the first paint that is the
  // prop; after a soft navigation it is the cookie the server just read.
  useEffect(() => {
    setCurrent(liveTheme(theme));
  }, [theme]);

  function toggle() {
    // Read the document, not the prop: a click does not re-render the server, so
    // a prop-based `next` would stay on the value this request was rendered with
    // and every press after the first would write the same theme again.
    const next: Theme = liveTheme(current) === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    setCurrent(next);
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
  }

  const label = t(current === 'dark' ? 'toLight' : 'toDark');

  return (
    <button
      type="button"
      onClick={toggle}
      data-testid="theme-toggle"
      data-theme-current={current}
      aria-label={label}
      title={label}
      className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface text-fg-3 shadow-sm transition hover:border-brand-300 hover:text-brand-700 active:scale-95 motion-reduce:transition-none dark:hover:text-brand-300"
    >
      {current === 'dark' ? (
        <svg aria-hidden width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round">
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.2 4.2l1.6 1.6M18.2 18.2l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.2 19.8l1.6-1.6M18.2 5.8l1.6-1.6" />
        </svg>
      ) : (
        <svg aria-hidden width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.5 14.4A8.6 8.6 0 0 1 9.6 3.5a8.6 8.6 0 1 0 10.9 10.9Z" />
        </svg>
      )}
    </button>
  );
}
