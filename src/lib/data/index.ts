import { supabaseRepository } from './supabase/repository';
import type { SijilRepository } from './repository';

/**
 * The data layer, in one place.
 *
 * Every screen and server action reaches the database through this function,
 * and nothing above this layer imports a database client.
 */
export function getRepository(): SijilRepository {
  return supabaseRepository;
}

export type { SijilRepository } from './repository';
export * from './types';
