import { defineRouting } from 'next-intl/routing';

/**
 * Locale-based routing (next-intl docs: "Setup locale-based routing").
 * - `localePrefix: 'always'` keeps the locale in the URL, so every screen has a
 *   shareable Arabic and English link.
 * - `localeCookie` is the "remember my manual choice" cookie: next-intl writes it
 *   when a visitor opens a prefixed route, and reads it before `accept-language`
 *   on the next visit to `/`.
 * - Arabic is the default locale: Sijil is an Arabic-first product, English is
 *   the second language, not the other way round.
 */
export const routing = defineRouting({
  locales: ['ar', 'en'],
  defaultLocale: 'ar',
  localePrefix: 'always',
  localeCookie: {
    name: 'SIJIL_LOCALE',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
  },
  // Product decision (main, 2026-12-21): Arabic on a first visit whatever the
  // browser language is. English is one click away and the cookie keeps it.
  localeDetection: false,
});

export type AppLocale = (typeof routing.locales)[number];
