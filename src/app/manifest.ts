import type { MetadataRoute } from 'next';

/**
 * The web app manifest, so an installed Sijil gets the app icon and the brand
 * colour rather than a screenshot and the browser's default chrome.
 *
 * The artwork is the same file the tab uses (public/brand), and the colours are
 * the identity's teal with the app's own light canvas.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'سِجل — Sijil',
    short_name: 'Sijil',
    description: 'نظام سجلات عربي للشركات: العملاء والطلبات وسجل التدقيق والصلاحيات.',
    start_url: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: '#0B8A80',
    icons: [
      { src: '/brand/sijil-appicon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/brand/sijil-appicon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      {
        src: '/brand/sijil-appicon-1024-square.png',
        sizes: '1024x1024',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
  };
}
