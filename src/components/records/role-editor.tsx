'use client';

import { useActionState, useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { updateRole } from '@/app/[locale]/users/actions';
import { SubmitButton } from '@/components/ui/submit-button';
import { emptyRoleState, type RoleFormState } from '@/lib/forms/state';
import type { Role } from '@/lib/data/types';

/**
 * Pick a role, confirm it, see it land.
 *
 * Two steps on purpose: a role change is not an accident people should make by
 * brushing a dropdown. Nothing is sent until the confirmation button is pressed,
 * and the success line names the person and the new role.
 */
export function RoleEditor({
  userId,
  userName,
  accountKey,
  currentRole,
  roles,
  locale,
}: {
  userId: string;
  userName: string;
  /** Stable handle for tests: the account email. */
  accountKey: string;
  currentRole: Role;
  roles: Role[];
  locale: string;
}) {
  const t = useTranslations('users');
  const tRoles = useTranslations('roles');
  const [state, formAction, isPending] = useActionState<RoleFormState, FormData>(
    updateRole,
    emptyRoleState,
  );
  const [selected, setSelected] = useState<Role>(currentRole);
  const [confirming, setConfirming] = useState(false);

  // A new role from the server is the new baseline.
  useEffect(() => {
    if (state.status === 'ok' && state.role) {
      setSelected(state.role);
      setConfirming(false);
    }
  }, [state]);

  const errorKey = state.errors._form?.[0];

  if (roles.length === 0) {
    return <span className="text-[11.5px] text-faint">{t('lastManager')}</span>;
  }

  return (
    <form action={formAction} className="flex flex-col items-start gap-1.5">
      <input type="hidden" name="id" value={userId} />
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="role" value={selected} />

      <div className="flex items-center gap-1.5">
        <select
          aria-label={t('selectLabel', { name: userName })}
          data-testid={`role-select-${accountKey}`}
          value={selected}
          disabled={isPending}
          onChange={(event) => {
            setSelected(event.target.value as Role);
            setConfirming(false);
          }}
          className="rounded-lg border border-line bg-surface px-2 py-1 text-[12.5px] text-fg-2 shadow-sm focus:border-brand-400"
        >
          {[currentRole, ...roles.filter((role) => role !== currentRole)].map((role) => (
            <option key={role} value={role}>
              {tRoles(role)}
            </option>
          ))}
        </select>

        {selected === currentRole ? null : confirming ? null : (
          <button
            type="button"
            data-testid={`role-change-${accountKey}`}
            onClick={() => setConfirming(true)}
            className="rounded-lg border border-line px-2 py-1 text-[12px] font-medium text-fg-3 hover:bg-canvas"
          >
            {t('change')}
          </button>
        )}
      </div>

      {selected !== currentRole && confirming ? (
        <div className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 p-2">
          <p className="text-[11.5px] font-medium text-amber-900 dark:text-amber-200">{t('confirmTitle')}</p>
          <p className="mt-0.5 text-[11.5px] leading-relaxed text-amber-900 dark:text-amber-200">
            {t('confirmBody', {
              name: userName,
              from: tRoles(currentRole),
              to: tRoles(selected),
            })}
          </p>
          <div className="mt-1.5 flex items-center gap-1.5">
            <SubmitButton
              pending={isPending}
              data-testid={`role-confirm-${accountKey}`}
              className="rounded-lg bg-brand-600 px-2 py-1 text-[11.5px] font-medium text-white hover:bg-brand-700"
            >
              {t('confirm')}
            </SubmitButton>
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-amber-300 dark:border-amber-500/40 px-2 py-1 text-[11.5px] font-medium text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-500/20"
            >
              {t('cancel')}
            </button>
          </div>
        </div>
      ) : null}

      {state.status === 'ok' && state.role ? (
        <p role="status" data-testid={`role-saved-${accountKey}`} className="text-[11.5px] text-emerald-700 dark:text-emerald-400">
          {t('saved', { name: userName, role: tRoles(state.role) })}
        </p>
      ) : null}

      {errorKey ? (
        <p role="alert" data-testid={`role-error-${accountKey}`} className="text-[11.5px] text-rose-600 dark:text-rose-400">
          {t(errorKey as 'failed')}
        </p>
      ) : null}
    </form>
  );
}
