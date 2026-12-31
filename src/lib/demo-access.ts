import { DEMO_PASSWORD, SUPABASE_DEMO_ACCOUNTS } from '@/lib/demo-accounts';

/**
 * One-click demo sign-in.
 *
 * The three accounts on the Supabase project share one password, and it is
 * already public: the sign-in form shows it as placeholder text so anyone
 * opening the project can get in. These buttons use the same credentials
 * through the same server-side sign-in as the form, so what they hand out is a
 * real session with a real role, not a bypass of anything.
 *
 * It is off unless NEXT_PUBLIC_DEMO_ACCESS is exactly `1`. A real deployment
 * turns it off by deleting that line from the environment, and the block
 * disappears from the sign-in screen.
 */
export function demoAccessEnabled(flag = process.env.NEXT_PUBLIC_DEMO_ACCESS): boolean {
  return flag === '1';
}

/**
 * The account behind a button. The slot is the role the button offers, and the
 * lookup goes through the documented list, so a form cannot name an account
 * that is not one of the three.
 */
export function demoAccountFor(slot: string): { email: string; password: string } | null {
  const account = SUPABASE_DEMO_ACCOUNTS.find((entry) => entry.role === slot);
  return account ? { email: account.email, password: DEMO_PASSWORD } : null;
}
