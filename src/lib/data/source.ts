/**
 * Which data source the app is reading.
 *
 * Kept in its own module so the proxy can ask the question without pulling the
 * repositories (and next/headers) into the request pipeline.
 */
export type DataSource = 'mock' | 'supabase';

export function dataSource(): DataSource {
  const configured = process.env.SIJIL_DATA_SOURCE;
  if (configured === 'supabase') return 'supabase';
  if (configured === 'mock') return 'mock';
  return process.env.NEXT_PUBLIC_SUPABASE_URL ? 'supabase' : 'mock';
}

export function isSupabase() {
  return dataSource() === 'supabase';
}
