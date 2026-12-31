'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { demoAccessEnabled, demoAccountFor } from '@/lib/demo-access';

/**
 * Demo sign-in.
 *
 * It writes the chosen account id into the demo cookie that the repository reads, so
 * every screen sees the same user for the rest of the session. It is not
 * authentication: no password, no token, no verification. Mock mode only: in
 * Supabase mode the form below signs in against Supabase Auth instead.
 */
export async function signInAsDemo(formData: FormData) {
  const profileId = String(formData.get('profile_id') ?? '');
  const locale = String(formData.get('locale') ?? 'ar');

  // The id has to be a real demo account; the form cannot invent one.
  const { getRepository } = await import('@/lib/data');
  const profiles = await getRepository().listProfiles();
  if (!profiles.some((profile) => profile.id === profileId)) {
    throw new Error('UNKNOWN_ACCOUNT');
  }

  const store = await cookies();
  store.set('SIJIL_DEMO_PROFILE', profileId, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    maxAge: 60 * 60 * 12,
  });

  redirect(`/${locale}`);
}

export async function signOutDemo(formData: FormData) {
  const locale = String(formData.get('locale') ?? 'ar');
  const store = await cookies();
  store.delete('SIJIL_DEMO_PROFILE');
  redirect(`/${locale}/signin`);
}

/**
 * What the one-click buttons show when they cannot sign anyone in.
 * Keys, not sentences.
 */
export type DemoAccessState = {
  status: 'idle' | 'error';
  error?: 'demoDisabled' | 'invalidCredentials' | 'unknown';
};

/**
 * One-click demo sign-in.
 *
 * The same three accounts and the same Supabase Auth call as the password form,
 * with the credentials the project already documents on screen. The guard runs
 * first, before any client is built: with NEXT_PUBLIC_DEMO_ACCESS absent the
 * action answers "no access" and touches nothing at all.
 */
export async function signInAsRole(
  _prev: DemoAccessState,
  formData: FormData,
): Promise<DemoAccessState> {
  if (!demoAccessEnabled()) return { status: 'error', error: 'demoDisabled' };

  const slot = String(formData.get('role') ?? '');
  const locale = String(formData.get('locale') ?? 'ar');
  const account = demoAccountFor(slot);
  if (!account) return { status: 'error', error: 'unknown' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(account);
  if (error) {
    return { status: 'error', error: error.status === 400 ? 'invalidCredentials' : 'unknown' };
  }

  redirect(`/${locale}`);
}

/** What the password form shows under the fields. Keys, not sentences. */
export type SignInState = {
  status: 'idle' | 'error';
  error?: 'missingFields' | 'invalidCredentials' | 'unconfirmed' | 'rateLimited' | 'unknown';
};

/**
 * Real sign-in: email + password against Supabase Auth.
 *
 * The session lands in cookies through the SSR client, so the proxy and every
 * server component see the same user on the next request. Supabase mode only.
 */
export async function signInWithPassword(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const locale = String(formData.get('locale') ?? 'ar');

  if (!email || !password) return { status: 'error', error: 'missingFields' };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const message = error.message.toLowerCase();
    if (message.includes('email not confirmed')) {
      return { status: 'error', error: 'unconfirmed' };
    }
    if (message.includes('rate limit') || error.status === 429) {
      return { status: 'error', error: 'rateLimited' };
    }
    if (error.status === 400 || message.includes('invalid login credentials')) {
      return { status: 'error', error: 'invalidCredentials' };
    }
    return { status: 'error', error: 'unknown' };
  }

  redirect(`/${locale}`);
}
