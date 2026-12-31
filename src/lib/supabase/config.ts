/**
 * The two public Supabase values, read in one place.
 *
 * Separate from the server client so the proxy can read them without pulling
 * `next/headers` into the request pipeline.
 */
export function supabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      'Supabase is selected as the data source but NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is missing. Add it to .env.local.',
    );
  }

  return { url, key };
}
