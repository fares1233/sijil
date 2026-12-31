import createMiddleware from 'next-intl/middleware';
import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { routing } from './i18n/routing';
import { isSupabase } from './lib/data/source';
import { supabaseConfig } from './lib/supabase/config';

/**
 * Locale negotiation and the locale cookie live here.
 * Next.js 16 renamed `middleware.ts` to `proxy.ts`; next-intl supports both.
 *
 * `localeDetection` is off on purpose (see DECISIONS.md): a first visit is always
 * Arabic, whatever the browser language is. The cookie is still honoured, so a
 * visitor who picked English comes back to English instead of being reset to
 * Arabic every time they open `/`.
 *
 * In Supabase mode the proxy does two more things, both from the Supabase SSR
 * guide: it refreshes the session cookies on every request (a Server Component
 * cannot write them), and it sends anyone without a session to /signin. Mock
 * mode is untouched: the demo cookie is read by the repository, not here.
 */
const handleI18n = createMiddleware(routing);

const LOCALE_COOKIE = 'SIJIL_LOCALE';

/** Paths that are open without a session, without the locale prefix. */
const PUBLIC_PATHS = ['/signin'];

function localeFrom(pathname: string) {
  const [, first] = pathname.split('/');
  if (first && (routing.locales as readonly string[]).includes(first)) return first;
  return routing.defaultLocale;
}

export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === '/') {
    const saved = request.cookies.get(LOCALE_COOKIE)?.value;
    if (saved && (routing.locales as readonly string[]).includes(saved)) {
      const url = request.nextUrl.clone();
      url.pathname = `/${saved}`;
      return NextResponse.redirect(url);
    }
  }

  const response = handleI18n(request);

  if (!isSupabase()) return response;

  const locale = localeFrom(pathname);

  try {
    const { url, key } = supabaseConfig();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          // The refreshed tokens go back to the browser and, in the same pass,
          // to this request so server components read the new ones.
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });

    const { data } = await supabase.auth.getClaims();
    const signedIn = Boolean(data?.claims?.sub);

    const pathWithoutLocale = pathname.slice(`/${locale}`.length) || '/';
    const isPublic = PUBLIC_PATHS.includes(pathWithoutLocale);

    if (!signedIn && !isPublic) {
      const url = request.nextUrl.clone();
      url.pathname = `/${locale}/signin`;
      url.search = '';
      const redirect = NextResponse.redirect(url);
      response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
      return redirect;
    }
  } catch {
    // Supabase unreachable: fall through rather than lock the app out of its own
    // sign-in screen. The screen itself will show the connection error.
    return response;
  }

  return response;
}

export const config = {
  matcher: '/((?!api|trpc|_next|_vercel|.*\\..*).*)',
};
