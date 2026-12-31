import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { supabaseConfig } from './config';

/**
 * One server client per request, built from `cookies()` with getAll/setAll,
 * as the current Supabase Next.js SSR guide says. Used by the repository, the
 * sign-in actions and the proxy.
 */
export async function createSupabaseServerClient() {
  const { url, key } = supabaseConfig();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component. Safe to ignore when the proxy
          // refreshes the session.
        }
      },
    },
  });
}
