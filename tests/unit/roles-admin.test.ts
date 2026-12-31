import { describe, expect, it } from 'vitest';
import { assignableRoles, evaluateRoleChange } from '@/lib/auth/roles-admin';
import type { Profile, Role } from '@/lib/data/types';

function profile(id: string, role: Role): Profile {
  return {
    id,
    full_name: `Person ${id}`,
    email: `${id}@sijil.app`,
    role,
    locale: 'ar',
    created_at: '2026-01-01T09:00:00.000Z',
    role_changed_at: '2026-01-01T09:00:00.000Z',
  };
}

const manager = profile('m1', 'manager');
const secondManager = profile('m2', 'manager');
const employee = profile('e1', 'employee');
const viewer = profile('v1', 'viewer');

describe('evaluateRoleChange', () => {
  it('lets a manager change someone else', () => {
    const profiles = [manager, employee, viewer];
    expect(
      evaluateRoleChange({ actor: manager, target: viewer, nextRole: 'employee', profiles }),
    ).toEqual({ allowed: true });
  });

  it('refuses an employee changing anyone, including themselves', () => {
    const profiles = [manager, employee, viewer];
    expect(
      evaluateRoleChange({ actor: employee, target: viewer, nextRole: 'manager', profiles }),
    ).toEqual({ allowed: false, reason: 'forbidden' });
    expect(
      evaluateRoleChange({ actor: employee, target: employee, nextRole: 'manager', profiles }),
    ).toEqual({ allowed: false, reason: 'forbidden' });
  });

  it('refuses a viewer changing anyone', () => {
    const profiles = [manager, employee, viewer];
    expect(
      evaluateRoleChange({ actor: viewer, target: viewer, nextRole: 'manager', profiles }),
    ).toEqual({ allowed: false, reason: 'forbidden' });
  });

  it('refuses the last manager demoting themselves, and says why', () => {
    const profiles = [manager, employee, viewer];
    expect(
      evaluateRoleChange({ actor: manager, target: manager, nextRole: 'employee', profiles }),
    ).toEqual({ allowed: false, reason: 'last-manager' });
  });

  it('allows a self-demotion once a second manager exists', () => {
    const profiles = [manager, secondManager, employee];
    expect(
      evaluateRoleChange({ actor: manager, target: manager, nextRole: 'viewer', profiles }),
    ).toEqual({ allowed: true });
  });

  it('refuses demoting the last manager even from another manager account', () => {
    // A manager whose own row is the only manager: the target is the actor.
    const profiles = [manager, employee];
    expect(
      evaluateRoleChange({ actor: manager, target: manager, nextRole: 'viewer', profiles }),
    ).toEqual({ allowed: false, reason: 'last-manager' });
  });

  it('treats setting the current role again as no change', () => {
    const profiles = [manager, employee];
    expect(
      evaluateRoleChange({ actor: manager, target: employee, nextRole: 'employee', profiles }),
    ).toEqual({ allowed: false, reason: 'no-change' });
  });

  it('refuses a missing target', () => {
    const profiles = [manager];
    expect(
      evaluateRoleChange({ actor: manager, target: null, nextRole: 'viewer', profiles }),
    ).toEqual({ allowed: false, reason: 'not-found' });
  });
});

describe('assignableRoles', () => {
  it('offers a manager every other role for a normal account', () => {
    const profiles = [manager, employee, viewer];
    expect(assignableRoles(manager, viewer, profiles)).toEqual(['manager', 'employee']);
  });

  it('offers nothing for the last manager, so the control cannot even try', () => {
    const profiles = [manager, employee];
    expect(assignableRoles(manager, manager, profiles)).toEqual([]);
  });

  it('offers nothing at all to a non-manager', () => {
    const profiles = [manager, employee, viewer];
    expect(assignableRoles(employee, viewer, profiles)).toEqual([]);
  });
});
