'use client';

import { useActionState, useEffect, useRef } from 'react';
import { useTranslations } from 'next-intl';
import { addComment } from '@/app/[locale]/requests/actions';
import { SubmitButton } from '@/components/ui/submit-button';
import { emptyCommentState, type CommentFormState } from '@/lib/forms/state';

/**
 * One textarea and one button. Enter submits, Shift+Enter adds a line, and the
 * field clears itself once the server confirms the comment was written.
 */
export function CommentForm({
  requestId,
  locale,
  canComment,
}: {
  requestId: string;
  locale: string;
  canComment: boolean;
}) {
  const t = useTranslations('comments');
  const [state, formAction, isPending] = useActionState<CommentFormState, FormData>(
    addComment,
    emptyCommentState,
  );
  const fieldRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (state.status === 'ok' && fieldRef.current) {
      fieldRef.current.value = '';
    }
  }, [state]);

  if (!canComment) {
    return (
      <p className="rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-[12px] text-amber-900 dark:text-amber-200">
        {t('readOnly')}
      </p>
    );
  }

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="request_id" value={requestId} />
      <input type="hidden" name="locale" value={locale} />

      <label className="sr-only" htmlFor="comment-body">
        {t('title')}
      </label>
      <textarea
        id="comment-body"
        ref={fieldRef}
        name="body"
        rows={2}
        placeholder={t('placeholder')}
        aria-invalid={Boolean(state.errors.body)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }
        }}
        className="w-full resize-y rounded-lg border border-line bg-surface px-3 py-2 text-[13px] text-fg-2 shadow-sm placeholder:text-faint focus:border-brand-400"
      />

      <div className="flex items-center gap-2">
        <SubmitButton
          pending={isPending}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-[12.5px] font-medium text-white shadow-sm transition hover:bg-brand-700"
        >
          {t('submit')}
        </SubmitButton>
        {state.errors.body ? (
          <span className="text-[11.5px] text-rose-600 dark:text-rose-400">{t('required')}</span>
        ) : null}
        {state.errors._form ? (
          <span className="text-[11.5px] text-rose-600 dark:text-rose-400">{t('readOnly')}</span>
        ) : null}
      </div>
    </form>
  );
}
