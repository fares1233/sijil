'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { DEMO_PASSWORD, SUPABASE_DEMO_ACCOUNTS } from '@/lib/demo-accounts';
import { SubmitButton } from '@/components/ui/submit-button';
import { signInWithPassword, type SignInState } from './actions';

const INITIAL: SignInState = { status: 'idle' };

/**
 * The demo credentials are hinted as placeholder text so anyone opening the
 * demo project can sign in without asking for them. Latin text in both locales,
 * so it reads left to right inside the LTR fields even on the Arabic screen.
 */
const DEMO_EMAIL = SUPABASE_DEMO_ACCOUNTS.find((account) => account.role === 'manager')?.email ?? '';

/**
 * Email + password sign-in against Supabase Auth.
 *
 * A plain form posting a server action: no client-side session handling, the
 * cookies are written by the action and the proxy picks them up on the next
 * request. Supabase mode only.
 */
export function PasswordForm({ locale }: { locale: string }) {
  const t = useTranslations('signin');
  const [state, action, pending] = useActionState(signInWithPassword, INITIAL);

  const errorText =
    state.status === 'error' && state.error
      ? t(`error_${state.error}` as 'error_unknown')
      : null;

  return (
    <form action={action} className="mt-6 space-y-4">
      <input type="hidden" name="locale" value={locale} />

      <div className="space-y-1.5">
        <label htmlFor="email" className="block text-[12.5px] font-medium text-fg-3">
          {t('email')}
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          dir="ltr"
          placeholder={DEMO_EMAIL}
          required
          data-testid="signin-email"
          className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-[13.5px] text-fg outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="block text-[12.5px] font-medium text-fg-3">
          {t('password')}
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          dir="ltr"
          placeholder={DEMO_PASSWORD}
          required
          data-testid="signin-password"
          className="w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-[13.5px] text-fg outline-none transition focus:border-brand-500 focus:ring-1 focus:ring-brand-500"
        />
      </div>

      {errorText ? (
        <p
          role="alert"
          data-testid="signin-error"
          className="rounded-lg bg-rose-50 dark:bg-rose-500/10 px-3 py-2 text-[12.5px] leading-relaxed text-rose-800 dark:text-rose-200"
        >
          {errorText}
        </p>
      ) : null}

      <SubmitButton
        pending={pending}
        data-testid="signin-submit"
        className="w-full rounded-lg bg-brand-600 px-3 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-brand-700"
      >
        {t('signIn')}
      </SubmitButton>
    </form>
  );
}
