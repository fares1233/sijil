'use client';

import { useActionState } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import { saveRequest } from '@/app/[locale]/requests/actions';
import { emptyFormState, type FormState } from '@/lib/forms/state';
import type { Priority, RequestStatus } from '@/lib/data/types';

type Option = { value: string; label: string };

const field =
  'h-10 w-full rounded-lg border border-line bg-surface px-3 text-[13px] text-fg-2 shadow-sm transition placeholder:text-faint hover:border-line-strong focus:border-brand-400 aria-[invalid=true]:border-rose-400';
const label = 'mb-1 block text-[12px] font-medium text-muted';
const errorText = 'mt-1 flex items-start gap-1 text-[11.5px] leading-snug text-rose-700 dark:text-rose-300';

export function RequestForm({
  mode,
  locale,
  initial,
  clients,
  assignees,
  statuses,
  priorities,
}: {
  mode: 'create' | 'edit';
  locale: string;
  initial?: {
    id: string;
    title: string;
    description: string | null;
    client_id: string;
    status: RequestStatus;
    priority: Priority;
    amount: number | null;
    due_date: string | null;
    assignee_id: string | null;
  };
  clients: Option[];
  assignees: Option[];
  statuses: Option[];
  priorities: Option[];
}) {
  const t = useTranslations('form');
  const tCommon = useTranslations('common');
  const [state, formAction, isPending] = useActionState<FormState, FormData>(
    saveRequest,
    emptyFormState,
  );

  const errors = state.errors;

  /** The message for one field, announced as an alert and tied to its input. */
  function fieldError(name: string) {
    const message = errors[name]?.[0];
    if (!message) return null;
    return (
      <p id={`${name}-error`} role="alert" className={errorText}>
        <span aria-hidden>•</span>
        {t(message)}
      </p>
    );
  }

  /** `aria-describedby` only while that field actually has something to say. */
  function describedBy(name: string) {
    return errors[name] ? `${name}-error` : undefined;
  }

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="locale" value={locale} />
      {initial ? <input type="hidden" name="id" value={initial.id} /> : null}

      {errors._form ? (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12.5px] text-rose-800 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-200"
        >
          {t('saveFailed')}
        </p>
      ) : null}

      <div>
        <label className={label} htmlFor="title">
          {t('title')}
          <span aria-hidden className="ms-0.5 text-rose-600 dark:text-rose-400">
            *
          </span>
        </label>
        <input
          id="title"
          name="title"
          defaultValue={initial?.title ?? ''}
          className={field}
          aria-required="true"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={describedBy('title')}
        />
        {fieldError('title')}
      </div>

      <div>
        <label className={label} htmlFor="description">
          {t('description')}
        </label>
        <textarea
          id="description"
          name="description"
          rows={3}
          defaultValue={initial?.description ?? ''}
          className={`${field} h-auto py-2`}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className={label} htmlFor="client_id">
            {t('client')}
            <span aria-hidden className="ms-0.5 text-rose-600 dark:text-rose-400">
              *
            </span>
          </label>
          <select
            id="client_id"
            name="client_id"
            defaultValue={initial?.client_id ?? ''}
            className={field}
            aria-required="true"
            aria-invalid={Boolean(errors.client_id)}
            aria-describedby={describedBy('client_id')}
          >
            <option value="">{t('selectPlaceholder')}</option>
            {clients.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {fieldError('client_id')}
        </div>

        <div>
          <label className={label} htmlFor="assignee_id">
            {t('assignee')}
          </label>
          <select
            id="assignee_id"
            name="assignee_id"
            defaultValue={initial?.assignee_id ?? ''}
            className={field}
          >
            <option value="">{t('selectPlaceholder')}</option>
            {assignees.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={label} htmlFor="status">
            {t('status')}
          </label>
          <select id="status" name="status" defaultValue={initial?.status ?? 'new'} className={field}>
            {statuses.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={label} htmlFor="priority">
            {t('priority')}
          </label>
          <select
            id="priority"
            name="priority"
            defaultValue={initial?.priority ?? 'normal'}
            className={field}
          >
            {priorities.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={label} htmlFor="amount">
            {t('amount')}
          </label>
          <input
            id="amount"
            name="amount"
            type="number"
            min="0"
            step="500"
            inputMode="decimal"
            defaultValue={initial?.amount ?? ''}
            className={`${field} nums`}
            aria-invalid={Boolean(errors.amount)}
            aria-describedby={describedBy('amount')}
          />
          {fieldError('amount')}
        </div>

        <div>
          <label className={label} htmlFor="due_date">
            {t('dueDate')}
          </label>
          <input
            id="due_date"
            name="due_date"
            type="date"
            defaultValue={initial?.due_date ?? ''}
            className={`${field} nums`}
            aria-invalid={Boolean(errors.due_date)}
            aria-describedby={describedBy('due_date')}
          />
          {fieldError('due_date')}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="submit"
          disabled={isPending}
          aria-busy={isPending}
          className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3.5 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? tCommon('saving') : mode === 'create' ? t('submitCreate') : t('submitEdit')}
        </button>
        <Link
          href={initial ? `/requests/${initial.id}` : '/requests'}
          className="rounded-lg px-3 py-2 text-[13px] font-medium text-muted transition hover:bg-subtle"
        >
          {t('cancel')}
        </Link>
      </div>
    </form>
  );
}
