import { getTranslations } from 'next-intl/server';
import { demoAccessEnabled } from '@/lib/demo-access';
import { DemoAccess } from './demo-access';
import { PasswordForm } from './password-form';

/**
 * Sign-in: a real email + password form against Supabase Auth, which writes the
 * session cookies the proxy and every screen read. With
 * NEXT_PUBLIC_DEMO_ACCESS=1 it also offers the three documented accounts as
 * one-click buttons; the buttons are a real sign-in with those credentials,
 * not a bypass.
 */
export default async function SignInPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('signin');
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
      </div>
    </div>
  );
}
