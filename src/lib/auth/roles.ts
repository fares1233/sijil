import type { Role } from '@/lib/data/types';

/**
 * The permission matrix from the build plan, in code.
 *
 * The UI uses it to hide actions. It is not the security boundary: in Supabase
 * the same matrix becomes row-level security policies, so a forbidden action is
 * rejected by Postgres even if someone calls the endpoint directly.
 */
export type Permission =
  | 'clients.read'
  | 'clients.write'
  | 'clients.delete'
  | 'requests.read'
  | 'requests.write'
  | 'requests.delete'
  | 'requests.assign'
  | 'data.export'
  | 'audit.read'
  | 'users.manage';

const MANAGER: Permission[] = [
  'clients.read',
  'clients.write',
  'clients.delete',
  'requests.read',
  'requests.write',
  'requests.delete',
  'requests.assign',
  'data.export',
  'audit.read',
  'users.manage',
];

const EMPLOYEE: Permission[] = [
  'clients.read',
  'clients.write',
  'requests.read',
  'requests.write',
  'data.export',
];

const VIEWER: Permission[] = ['clients.read', 'requests.read'];

const MATRIX: Record<Role, Permission[]> = {
  manager: MANAGER,
  employee: EMPLOYEE,
  viewer: VIEWER,
};

export function can(role: Role, permission: Permission) {
  return MATRIX[role].includes(permission);
}
