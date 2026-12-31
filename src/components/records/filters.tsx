'use client';

import { Suspense, useEffect, useRef, useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { usePathname, useRouter } from '@/i18n/navigation';
import { IconSearch } from '@/components/ui/icons';
import { PendingLabel } from '@/components/ui/submit-button';

type Option = { value: string; label: string };

/**
 * Filter bar. Every control writes to the URL (and nothing else), so a filtered
 * view is refreshable, shareable and works with the back button.
 * `router.replace(..., {scroll: false})` keeps the scroll position while typing.
 */
function RequestFiltersInner({
  statuses,
  priorities,
  clients,
  assignees,
}: {
  statuses: Option[];
  priorities: Option[];
  clients: Option[];
  assignees: Option[];
}) {
  const t = useTranslations('requests');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentQuery = searchParams.get('q') ?? '';
  const [search, setSearch] = useState(currentQuery);
  const lastPushed = useRef(currentQuery);

  useEffect(() => {
    if (search === lastPushed.current) return;
    const timer = setTimeout(() => {
      lastPushed.current = search;
      update({ q: search || null });
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Keep the input in sync when the URL changes from elsewhere (back button).
  useEffect(() => {
    if (currentQuery !== lastPushed.current) {
      lastPushed.current = currentQuery;
      setSearch(currentQuery);
    }
  }, [currentQuery]);

  function update(overrides: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(overrides)) {
      if (value === null || value === '') params.delete(key);
      else params.set(key, value);
    }
    params.delete('page');
    const qs = params.toString();
    startTransition(() => {
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    });
  }

  const selectClass =
    'h-9 rounded-lg border border-line bg-surface ps-2.5 pe-7 text-[12.5px] text-fg-3 shadow-sm transition hover:border-line-strong focus:border-brand-400';

  const active =
    Boolean(searchParams.get('q')) ||
    Boolean(searchParams.get('status')) ||
    Boolean(searchParams.get('priority')) ||
    Boolean(searchParams.get('client')) ||
    Boolean(searchParams.get('assignee'));

  return (
    <div
      className={`flex flex-wrap items-center gap-2 border-b border-line-soft px-3 py-2.5 transition ${
        isPending ? 'opacity-70' : ''
      }`}
      aria-busy={isPending}
    >
      <div className="relative min-w-[13rem] flex-1">
        <IconSearch
          width={16}
          height={16}
          className="pointer-events-none absolute inset-y-0 start-2.5 my-auto text-faint"
        />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t('searchPlaceholder')}
          aria-label={tCommon('search')}
          className="h-9 w-full rounded-lg border border-line bg-surface ps-8 pe-2.5 text-[12.5px] text-fg-2 shadow-sm placeholder:text-faint focus:border-brand-400"
        />
      </div>

      <label className="sr-only" htmlFor="filter-status">
        {t('filterStatus')}
      </label>
      <select
        id="filter-status"
        className={selectClass}
        value={searchParams.get('status') ?? ''}
        onChange={(event) => update({ status: event.target.value || null })}
      >
        <option value="">{`${t('filterStatus')}: ${tCommon('all')}`}</option>
        {statuses.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-priority">
        {t('filterPriority')}
      </label>
      <select
        id="filter-priority"
        className={selectClass}
        value={searchParams.get('priority') ?? ''}
        onChange={(event) => update({ priority: event.target.value || null })}
      >
        <option value="">{`${t('filterPriority')}: ${tCommon('all')}`}</option>
        {priorities.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-client">
        {t('filterClient')}
      </label>
      <select
        id="filter-client"
        className={`${selectClass} max-w-[12rem]`}
        value={searchParams.get('client') ?? ''}
        onChange={(event) => update({ client: event.target.value || null })}
      >
        <option value="">{`${t('filterClient')}: ${tCommon('all')}`}</option>
        {clients.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      <label className="sr-only" htmlFor="filter-assignee">
        {t('filterAssignee')}
      </label>
      <select
        id="filter-assignee"
        className={`${selectClass} max-w-[11rem]`}
        value={searchParams.get('assignee') ?? ''}
        onChange={(event) => update({ assignee: event.target.value || null })}
      >
        <option value="">{`${t('filterAssignee')}: ${tCommon('all')}`}</option>
        {assignees.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {active ? (
        <button
          type="button"
          disabled={isPending}
          aria-busy={isPending}
          onClick={() => {
            lastPushed.current = '';
            setSearch('');
            startTransition(() => router.replace(pathname, { scroll: false }));
          }}
          className="h-9 rounded-lg px-2 text-[12.5px] font-medium text-muted-2 transition hover:bg-subtle hover:text-fg-3 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <PendingLabel pending={isPending}>{tCommon('clear')}</PendingLabel>
        </button>
      ) : null}
    </div>
  );
}

/** Suspense keeps `useSearchParams` from opting the whole page out of prerendering. */
export function RequestFilters(props: Parameters<typeof RequestFiltersInner>[0]) {
  return (
    <Suspense fallback={<div className="h-[3.25rem] border-b border-line-soft" />}>
      <RequestFiltersInner {...props} />
    </Suspense>
  );
}
