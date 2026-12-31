import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

const nextConfig: NextConfig = {
  typedRoutes: false,
  // exceljs is a Node library; keep it out of the bundler.
  serverExternalPackages: ['exceljs'],
  devIndicators: false,
  // The root layout sits under `[locale]`, so an unmatched URL needs the
  // documented global-not-found file to get the app's own 404 (and its theme).
  experimental: { globalNotFound: true },
};

export default withNextIntl(nextConfig);
