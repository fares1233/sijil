'use server';

import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Sign out of Supabase Auth and clear the session cookies.
 *
 * Lives next to the role matrix rather than on the sign-in screen because the
 * user card in the shell is what calls it, in both the sidebar and the mobile
 * drawer. Supabase mode only; mock mode keeps its cookie-based switch.
 */
export async function signOutSupabase(formData: FormData) {
  const locale = String(formData.get('locale') ?? 'ar');
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut();
  redirect(`/${locale}/signin`);
}
