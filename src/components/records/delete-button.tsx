'use client';

import { useTranslations } from 'next-intl';
import { deleteRequest } from '@/app/[locale]/requests/actions';
import { SubmitButton } from '@/components/ui/submit-button';

export function DeleteRequestButton({ id, locale }: { id: string; locale: string }) {
  const t = useTranslations('requests');

  return (
    <form
      action={deleteRequest}
      onSubmit={(event) => {
        if (!window.confirm(t('deleteConfirm'))) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="locale" value={locale} />
      <SubmitButton className="rounded-lg border border-rose-200 dark:border-rose-500/30 bg-surface px-3 py-2 text-[13px] font-medium text-rose-700 dark:text-rose-300 transition hover:bg-rose-50 dark:hover:bg-rose-500/15">
        {t('delete')}
      </SubmitButton>
    </form>
  );
}
