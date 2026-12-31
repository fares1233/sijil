'use client';

import { Suspense } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';
import { useTranslations } from 'next-intl';
import { IconGlobe } from '@/components/ui/icons';

/**
 * Switches locale while keeping the current path and query string.
 *
 * next-intl's proxy writes the locale cookie on the prefixed navigation, so the
 * choice survives the next visit to `/`. The label always shows the language you
 * would switch *to*, written in that language.
 */
function LanguageSwitcherInner() {
  const t = useTranslations('language');
  const params = useParams<{ locale: string }>();
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();

  const current = params.locale === 'en' ? 'en' : 'ar';
  const target = current === 'ar' ? 'en' : 'ar';
  const query = searchParams.toString();

  function switchLocale() {
    const href = query ? `${pathname}?${query}` : pathname;
    router.replace(href, { locale: target, scroll: false });
  }

  return (
    <button
      type="button"
      onClick={switchLocale}
      lang={target}
      aria-label={t('label')}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[13px] font-medium text-fg-3 shadow-sm transition hover:border-brand-300 hover:text-brand-700 dark:hover:text-brand-200"
    >
      <IconGlobe width={16} height={16} className="text-faint" />
      <span>{t('switchTo')}</span>
    </button>
  );
}

/**
 * `useSearchParams` opts the subtree into client-side rendering, so the switch
 * is wrapped in Suspense and the layout stays statically prerenderable.
 */
export function LanguageSwitcher() {
  return (
    <Suspense
      fallback={
        <span className="inline-block h-9 w-[5.5rem] rounded-lg border border-line bg-surface" />
      }
    >
      <LanguageSwitcherInner />
    </Suspense>
  );
}
