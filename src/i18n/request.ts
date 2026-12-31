import * as rootParams from 'next/root-params';
import { notFound } from 'next/navigation';
import { getRequestConfig } from 'next-intl/server';
import { hasLocale } from 'next-intl';
import { routing } from './routing';

/**
 * Message resolution for the current request.
 * The locale comes from the `[locale]` root param (Next.js 16 `next/root-params`),
 * which keeps pages eligible for static rendering.
 */
export default getRequestConfig(async ({ locale }) => {
  if (!locale) {
    const paramValue = await rootParams.locale();
    if (hasLocale(routing.locales, paramValue)) {
      locale = paramValue;
    } else {
      notFound();
    }
  }

  const resolved = locale as string;

  return {
    locale: resolved,
    messages: (await import(`../messages/${resolved}.json`)).default,
    timeZone: 'Africa/Cairo',
    formats: {
      dateTime: {
        short: { day: '2-digit', month: 'short', year: 'numeric' },
      },
    },
  };
});
