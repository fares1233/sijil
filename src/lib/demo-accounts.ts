import type { Role } from '@/lib/data/types';

/**
 * The three accounts on the Supabase project, and the password they share.
 *
 * Only for showing on screen: the sign-in form hints the manager one, and the
 * Users screen lists the other two so someone trying the project can switch
 * role without asking for credentials. Real authentication is still Supabase
 * Auth, and these values grant nothing on their own.
 */
export const SUPABASE_DEMO_ACCOUNTS: { email: string; role: Role }[] = [
  { email: 'manager@sijil.app', role: 'manager' },
  { email: 'employee@sijil.app', role: 'employee' },
  { email: 'viewer@sijil.app', role: 'viewer' },
];

export const DEMO_PASSWORD = 'SijilDemo!2026';
