import type { Role } from '@/lib/data/types';

/**
 * The three demo accounts the sign-in screen offers.
 *
 * Keyed by the demo slot, not by the account's current role: a manager can
 * change Nour to employee, and the "viewer" slot must still be there to sign
 * back in as her. The button shows her current role as text.
 */
export const DEMO_ACCOUNTS: { key: Role; email: string }[] = [
  { key: 'manager', email: 'fares.melshafey@gmail.com' },
  { key: 'employee', email: 'mariam.abdelrahman@sijil.app' },
  { key: 'viewer', email: 'nour.hassan@sijil.app' },
];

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
