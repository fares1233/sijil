import { describe, expect, it } from 'vitest';
import { can } from '@/lib/auth/roles';
import { ROLES } from '@/lib/data/types';

describe('permission matrix', () => {
  it('lets every role read clients and requests', () => {
    for (const role of ROLES) {
      expect(can(role, 'clients.read')).toBe(true);
      expect(can(role, 'requests.read')).toBe(true);
    }
  });

  it('keeps the viewer read-only', () => {
    expect(can('viewer', 'requests.write')).toBe(false);
    expect(can('viewer', 'clients.write')).toBe(false);
    expect(can('viewer', 'data.export')).toBe(false);
    expect(can('viewer', 'audit.read')).toBe(false);
  });

  it('lets the employee write and export, but not delete or read the audit log', () => {
    expect(can('employee', 'requests.write')).toBe(true);
    expect(can('employee', 'clients.write')).toBe(true);
    expect(can('employee', 'data.export')).toBe(true);
    expect(can('employee', 'requests.delete')).toBe(false);
    expect(can('employee', 'clients.delete')).toBe(false);
    expect(can('employee', 'audit.read')).toBe(false);
    expect(can('employee', 'requests.assign')).toBe(false);
  });

  it('gives the manager everything', () => {
    for (const permission of [
      'requests.delete',
      'clients.delete',
      'requests.assign',
      'audit.read',
      'users.manage',
    ] as const) {
      expect(can('manager', permission)).toBe(true);
    }
  });
});
