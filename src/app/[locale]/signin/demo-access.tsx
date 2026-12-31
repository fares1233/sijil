'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { SubmitButton } from '@/components/ui/submit-button';
import { signInAsRole, type DemoAccessState } from './actions';

const INITIAL: DemoAccessState = { status: 'idle' };
const SLOTS = ['manager', 'employee', 'viewer'] as const;

/**
 * The three one-click demo buttons, Supabase mode.
 *
 * Each is its own form posting the server action, so it works without any
 * client-side session code: the action signs in against Supabase Auth and the
 * proxy picks the new cookies up on the next request. The role names are the
 * same `roles` labels the rest of the app uses.
 */
export function DemoAccess({ locale }: { locale: string }) {
  const t = useTranslations('signin');
  const tRoles = useTranslations('roles');
  const [state, action, pending] = useActionState(signInAsRole, INITIAL);

  const errorText =
    state.status === 'error' && state.error ? t(`demoError_${state.error}` as 'demoError_unknown') : null;

  return (
    <div className="mt-6">
      <p className="text-[11.5px] font-semibold tracking-wide text-amber-700 uppercase dark:text-amber-300">
        {t('demoAccessTitle')}
      </p>

      <ul className="mt-2 grid gap-2 sm:grid-cols-3">
        {SLOTS.map((slot) => (
          <li key={slot}>
            <form action={action}>
              <input type="hidden" name="role" value={slot} />
              <input type="hidden" name="locale" value={locale} />
              <SubmitButton
                pending={pending}
                data-testid={`demo-access-${slot}`}
                className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-[13px] font-semibold text-fg transition hover:border-line-strong"
              >
                {tRoles(slot)}
              </SubmitButton>
            </form>
          </li>
        ))}
      </ul>

      <p className="mt-2 text-[11.5px] leading-relaxed text-muted-2">{t('demoAccessHint')}</p>

      {errorText ? (
        <p
          role="alert"
          data-testid="demo-access-error"
          className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-[12.5px] leading-relaxed text-rose-800 dark:bg-rose-500/10 dark:text-rose-200"
        >
          {errorText}
        </p>
      ) : null}
    </div>
  );
}
