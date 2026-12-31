import { mockRepository } from './mock/repository';
import { supabaseRepository } from './supabase/repository';
import type { SijilRepository } from './repository';
import { dataSource } from './source';

/**
 * The only place that decides where data comes from.
 *
 * Default: mock (no Supabase URL configured).
 * SIJIL_DATA_SOURCE=supabase plus the two NEXT_PUBLIC_SUPABASE_* keys in
 * .env.local and every screen reads real rows.
 */
export { dataSource, isSupabase } from './source';
export type { DataSource } from './source';

export function getRepository(): SijilRepository {
  return dataSource() === 'supabase' ? supabaseRepository : mockRepository;
}

export type { SijilRepository } from './repository';
export * from './types';
