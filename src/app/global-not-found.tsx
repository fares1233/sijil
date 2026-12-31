import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { routing } from '@/i18n/routing';
import { parseTheme, THEME_COOKIE } from '@/lib/theme';
import './globals.css';

/**
 * The 404 for a URL that matches no route at all.
 *
 * The app's root layout lives under the `[locale]` segment, so an unknown URL
 * never reaches it and Next would fall back to its own page: English, unstyled,
 * and following the operating system rather than the chosen theme. This file is
 * the documented answer for that shape of app (`global-not-found`, enabled in
 * next.config.ts). It has to bring its own <html>, <body> and stylesheet,
 * because it bypasses the layout entirely.
 */
export const metadata: Metadata = { title: '404' };

const LOCALE_COOKIE = 'SIJIL_LOCALE';

export default async function GlobalNotFound() {
  const jar = await cookies();
  const saved = jar.get(LOCALE_COOKIE)?.value;
  const locale = (routing.locales as readonly string[]).includes(saved ?? '')
    ? (saved as string)
    : routing.defaultLocale;
  const theme = parseTheme(jar.get(THEME_COOKIE)?.value);
  const t = await getTranslations({ locale, namespace: 'errors' });
  const tSignin = await getTranslations({ locale, namespace: 'signin' });

  return (
    <html lang={locale} dir={locale === 'ar' ? 'rtl' : 'ltr'} data-theme={theme}>
      <body className="font-sans">
        <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col items-center justify-center px-4 py-8 text-center">
          <p className="text-[13px] font-semibold text-brand-600 dark:text-brand-300">404</p>
          <h1 className="mt-1 text-[20px] font-bold text-fg">{t('notFoundTitle')}</h1>
          <p className="mt-1.5 max-w-md text-[13.5px] leading-relaxed text-muted">
            {t('notFoundBody')}
          </p>
          <Link
            href={`/${locale}`}
            className="mt-4 rounded-lg bg-brand-600 px-3.5 py-2 text-[13px] font-medium text-white transition hover:bg-brand-700"
          >
            {tSignin('backToApp')}
          </Link>
        </main>
      </body>
    </html>
  );
}
