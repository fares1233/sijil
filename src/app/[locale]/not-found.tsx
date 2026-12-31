import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';

export default async function NotFound() {
  const t = await getTranslations('errors');
  const tCommon = await getTranslations('common');

  return (
    <div className="flex flex-col items-center justify-center gap-2 py-24 text-center">
      <p className="text-[13px] font-semibold text-brand-600 dark:text-brand-300">404</p>
      <h1 className="text-[20px] font-bold text-fg">{t('notFoundTitle')}</h1>
      <p className="text-[13px] text-muted-2">{t('notFoundBody')}</p>
      <Link
        href="/"
        className="mt-3 rounded-lg bg-brand-600 px-3.5 py-2 text-[13px] font-medium text-white hover:bg-brand-700"
      >
        {tCommon('back')}
      </Link>
    </div>
  );
}
