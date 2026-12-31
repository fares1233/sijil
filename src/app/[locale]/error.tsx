'use client';

import { useTranslations } from 'next-intl';

export default function ErrorBoundary({ reset }: { error: Error; reset: () => void }) {
  const t = useTranslations('errors');
  const tCommon = useTranslations('common');

  return (
    <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
      <h1 className="text-[20px] font-bold text-fg">{t('title')}</h1>
      <p className="text-[13px] text-muted-2">{t('body')}</p>
      <button
        type="button"
        onClick={reset}
        className="mt-3 rounded-lg bg-brand-600 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-brand-700"
      >
        {tCommon('retry')}
      </button>
    </div>
  );
}
