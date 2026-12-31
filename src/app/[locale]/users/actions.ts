'use server';

import { revalidatePath } from 'next/cache';
import { getRepository } from '@/lib/data';
import { evaluateRoleChange } from '@/lib/auth/roles-admin';
import type { Role } from '@/lib/data/types';
import type { RoleFormState } from '@/lib/forms/state';

const REFUSAL_KEY: Record<string, string> = {
  forbidden: 'forbidden',
  'last-manager': 'lastManager',
  'no-change': 'noChange',
  'not-found': 'notFound',
};

/**
 * Change one person's role.
 *
 * The decision comes from `evaluateRoleChange`, the same function the mock
 * repository and the unit tests use, and the same rule Postgres enforces with
 * RLS and the last-manager trigger. The client sends an id and a role; it
 * cannot send a decision.
 */
export async function updateRole(_prev: RoleFormState, formData: FormData): Promise<RoleFormState> {
  const repo = getRepository();
  const locale = String(formData.get('locale') ?? 'ar');
  const id = String(formData.get('id') ?? '');
  const nextRole = String(formData.get('role') ?? '');

  if (nextRole !== 'manager' && nextRole !== 'employee' && nextRole !== 'viewer') {
    return { status: 'error', errors: { _form: ['failed'] } };
  }

  const [actor, profiles] = await Promise.all([repo.getCurrentUser(), repo.listProfiles()]);
  const target = profiles.find((profile) => profile.id === id) ?? null;

  const decision = evaluateRoleChange({
    actor,
    target,
    nextRole: nextRole as Role,
    profiles,
  });

  if (!decision.allowed) {
    return { status: 'error', errors: { _form: [REFUSAL_KEY[decision.reason] ?? 'failed'] } };
  }

  try {
    await repo.updateProfileRole(id, nextRole as Role);
  } catch {
    // The repository refuses the same cases; anything else is a real failure.
    return { status: 'error', errors: { _form: ['failed'] } };
  }

  revalidatePath(`/${locale}/users`);
  revalidatePath(`/${locale}`);

  return { status: 'ok', errors: {}, role: nextRole as Role };
}
