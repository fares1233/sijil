import { can } from './roles';
import type { Profile, Role } from '@/lib/data/types';

/**
 * Who may change whose role.
 *
 * One rule, in one place, used by the Users screen, by the server action, by
 * the mock repository and by the unit tests. Postgres enforces the same rule
 * again (RLS on `profiles` plus the last-manager trigger in schema.sql), because
 * a UI check is not a security boundary.
 *
 * The rule:
 *   - only a manager may change any role (permission `users.manage`)
 *   - a manager may change their own role, through this same path, because
 *     there is no separate self-service route - but not if that would leave
 *     the system with no manager at all
 *   - the last manager can never be demoted, by anyone, including themselves
 */
export type RoleChangeRefusal = 'not-found' | 'forbidden' | 'no-change' | 'last-manager';

export type RoleChangeDecision =
  | { allowed: true }
  | { allowed: false; reason: RoleChangeRefusal };

export function evaluateRoleChange(input: {
  actor: Profile;
  target: Profile | null | undefined;
  nextRole: Role;
  profiles: Profile[];
}): RoleChangeDecision {
  const { actor, target, nextRole, profiles } = input;

  if (!target) return { allowed: false, reason: 'not-found' };
  if (!can(actor.role, 'users.manage')) return { allowed: false, reason: 'forbidden' };
  if (target.role === nextRole) return { allowed: false, reason: 'no-change' };

  if (target.role === 'manager' && nextRole !== 'manager') {
    const managers = profiles.filter((profile) => profile.role === 'manager');
    if (managers.length <= 1) return { allowed: false, reason: 'last-manager' };
  }

  return { allowed: true };
}

/** Convenience for the UI: which roles this person may hand out right now. */
export function assignableRoles(actor: Profile, target: Profile, profiles: Profile[]): Role[] {
  const roles: Role[] = ['manager', 'employee', 'viewer'];
  return roles.filter(
    (role) => role !== target.role && evaluateRoleChange({ actor, target, nextRole: role, profiles }).allowed,
  );
}
