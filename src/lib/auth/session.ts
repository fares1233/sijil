import { getRepository } from '@/lib/data';
import type { Profile } from '@/lib/data/types';

/**
 * The signed-in user, or null when nobody is signed in.
 *
 * Mock mode always has a user: the demo cookie falls back to the first account.
 * Supabase mode has no user until the sign-in form has been through, so the
 * layout has to be able to render the doorway without a profile. Everywhere
 * else the proxy has already sent anonymous visitors to /signin.
 */
export async function getCurrentUserOrNull(): Promise<Profile | null> {
  try {
    return await getRepository().getCurrentUser();
  } catch (error) {
    if (isMissingSession(error)) return null;
    throw error;
  }
}

function isMissingSession(error: unknown) {
  if (!error || typeof error !== 'object') return false;
  const candidate = error as { name?: string; code?: string; message?: string; status?: number };
  if (candidate.message === 'NOT_AUTHENTICATED') return true;
  if (candidate.name === 'AuthSessionMissingError') return true;
  if (candidate.code === 'session_missing') return true;
  return false;
}
