import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { notFound } from 'next/navigation';
import { hasLocale, NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { cookies } from 'next/headers';
import { Cairo, Inter } from 'next/font/google';
import { Analytics } from '@vercel/analytics/next';
import { routing } from '@/i18n/routing';
import { AppShell } from '@/components/layout/app-shell';
import { getCurrentUserOrNull } from '@/lib/auth/session';
import { parseTheme, THEME_COOKIE } from '@/lib/theme';
import '../globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' });
const cairo = Cairo({ subsets: ['arabic', 'latin'], variable: '--font-cairo', display: 'swap' });

/**
 * Every screen reads the signed-in user, so every screen renders per request.
 * Without this the shell is prerendered at build time and the user card shows
 * whichever account happened to render first.
 */
export const dynamic = 'force-dynamic';

/**
 * Web Analytics only has a script to serve on Vercel: anywhere else the tag
 * would point at a route that does not exist, so it is mounted only there and
 * a local run stays quiet. It is still inert until Web Analytics is enabled for
 * the project in the Vercel dashboard.
 */
const onVercel = process.env.VERCEL === '1';

/** The browser chrome follows the brand teal on mobile. */
export const viewport: Viewport = { themeColor: '#0B8A80' };

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: 'meta' });
  const tCommon = await getTranslations({ locale, namespace: 'common' });
  return {
    title: { default: t('title'), template: `%s · ${tCommon('appName')}` },
    description: t('description'),
    // The identity files live in public/brand: the SVG for browsers that take
    // it, the PNG sizes as the fallback, and the manifest for an installed app.
    manifest: '/manifest.webmanifest',
    icons: {
      icon: [
        { url: '/brand/sijil-appicon.svg', type: 'image/svg+xml' },
        { url: '/brand/sijil-appicon-32.png', sizes: '32x32', type: 'image/png' },
        { url: '/brand/sijil-appicon-48.png', sizes: '48x48', type: 'image/png' },
        { url: '/brand/sijil-appicon-192.png', sizes: '192x192', type: 'image/png' },
      ],
      shortcut: ['/brand/sijil-appicon-32.png'],
      apple: [{ url: '/brand/sijil-appicon-192.png', sizes: '192x192', type: 'image/png' }],
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const messages = await getMessages();
  // Read here, not in the browser: the attribute is in the server HTML, so the
  // first paint is already the right theme (see src/lib/theme.ts).
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value);
  // Null in Supabase mode until the sign-in form has been through; the proxy
  // sends anonymous visitors to /signin, so only the doorway renders without.
  const user = await getCurrentUserOrNull();
  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <html
      lang={locale}
      dir={dir}
      data-theme={theme}
      className={`${inter.variable} ${cairo.variable}`}
    >
      <body className="font-sans">
        <NextIntlClientProvider messages={messages}>
          <AppShell user={user} theme={theme}>
            {children}
          </AppShell>
        </NextIntlClientProvider>
        {onVercel ? <Analytics /> : null}
      </body>
    </html>
  );
}
