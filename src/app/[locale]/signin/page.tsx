import { getTranslations } from 'next-intl/server';
import { getRepository, isSupabase } from '@/lib/data';
import { initials } from '@/lib/format';
import type { Profile, Role } from '@/lib/data/types';
import { DEMO_ACCOUNTS } from '@/lib/demo-accounts';
import { demoAccessEnabled } from '@/lib/demo-access';
import { signInAsDemo, signOutDemo } from './actions';
import { DemoAccess } from './demo-access';
import { PasswordForm } from './password-form';

/**
 * Sign-in.
 *
 * Two modes, one route:
 *   - mock: the demo cards below. No password, no session token: the choice is
 *     written into the demo cookie the repository reads. Unchanged.
 *   - supabase: a real email + password form against Supabase Auth, which
 *     writes the session cookies the proxy and every screen read. With
 *     NEXT_PUBLIC_DEMO_ACCESS=1 it also offers the same three accounts as
 *     one-click buttons, so a visitor sees the work in seconds; the buttons are
 *     a real sign-in with the documented demo credentials, not a bypass.
 */
export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('signin');
  const tCommon = await getTranslations('common');

  if (isSupabase()) {
    const demo = demoAccessEnabled();

    return (
      <div className="mx-auto w-full max-w-md py-2 sm:py-6">
        <div className="rounded-card border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(15,28,33,0.04)] sm:p-8">
          <h1 className="text-[22px] font-bold text-fg">{t('supabaseTitle')}</h1>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
            {t('supabaseSubtitle')}
          </p>

          {demo ? <DemoAccess locale={locale} /> : null}

          <PasswordForm locale={locale} />

          {demo ? (
            <p
              data-testid="demo-notice"
              className="mt-5 rounded-lg bg-amber-50 p-3 text-[12px] leading-relaxed text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"
            >
              {t('demoNotice')}
            </p>
          ) : (
            <p className="mt-5 rounded-lg bg-canvas p-3 text-[12px] leading-relaxed text-muted">
              {t('supabaseNote')}
            </p>
          )}
        </div>
      </div>
    );
  }

  const tRoles = await getTranslations('roles');

  const repo = getRepository();
  const [profiles, current] = await Promise.all([repo.listProfiles(), repo.getCurrentUser()]);

  const accounts: { key: Role; profile: Profile }[] = [];
  for (const { key, email } of DEMO_ACCOUNTS) {
    const profile = profiles.find((p) => p.email === email);
    if (profile) accounts.push({ key, profile });
  }

  return (
    <div className="mx-auto w-full max-w-3xl py-2 sm:py-6">
      <div className="rounded-card border border-line bg-surface p-6 shadow-[0_1px_2px_rgba(15,28,33,0.04)] sm:p-8">
        <p className="text-[11.5px] font-semibold tracking-wide text-amber-700 dark:text-amber-300 uppercase">
          {tCommon('demoUser')}
        </p>
        <h1 className="mt-1.5 text-[22px] font-bold text-fg">{t('title')}</h1>
        <p className="mt-2 max-w-prose text-[13.5px] leading-relaxed text-muted">
          {t('subtitle')}
        </p>

        <ul className="mt-6 grid gap-3 sm:grid-cols-3">
          {accounts.map(({ key, profile }) => {
            const isCurrent = profile.id === current.id;
            return (
              <li key={key}>
                <form action={signInAsDemo} className="h-full">
                  <input type="hidden" name="profile_id" value={profile.id} />
                  <input type="hidden" name="slot" value={key} />
                  <input type="hidden" name="locale" value={locale} />
                  <button
                    type="submit"
                    data-testid={`signin-${key}`}
                    aria-current={isCurrent ? 'true' : undefined}
                    className={[
                      'flex h-full w-full flex-col gap-2 rounded-xl border p-3.5 text-start transition',
                      isCurrent
                        ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-500/15 ring-1 ring-brand-500'
                        : 'border-line hover:border-line-strong hover:bg-canvas',
                    ].join(' ')}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-inverse text-[11px] font-semibold text-white"
                      >
                        {initials(profile.full_name)}
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold text-fg">
                          {profile.full_name}
                        </span>
                        <span className="block truncate text-[11.5px] text-muted-2">
                          {tRoles(profile.role)}
                        </span>
                      </span>
                    </span>
                    <span className="block text-[11.5px] leading-relaxed text-muted">
                      {t(`${key}Hint`)}
                    </span>
                    <span className="mt-auto pt-1 text-[12px] font-medium text-brand-700 dark:text-brand-300">
                      {isCurrent ? t('current') : t('enter')}
                    </span>
                  </button>
                </form>
              </li>
            );
          })}
        </ul>

        <p className="mt-5 rounded-lg bg-amber-50 dark:bg-amber-500/10 p-3 text-[12px] leading-relaxed text-amber-900 dark:text-amber-200">
          {t('note')}
        </p>

        <form action={signOutDemo} className="mt-4">
          <input type="hidden" name="locale" value={locale} />
          <button
            type="submit"
            className="text-[12.5px] font-medium text-muted-2 underline-offset-4 hover:text-fg-2 hover:underline"
          >
            {t('backToApp')}
          </button>
        </form>
      </div>
    </div>
  );
}
