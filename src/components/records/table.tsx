import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import type { RequestSortField, RequestWithRelations, Sort } from '@/lib/data/types';
import { formatAmount, formatDate } from '@/lib/format';
import { hrefWith, nextSort, withParams, type QueryObject } from '@/lib/params';
import { PriorityLabel, RequestStatusBadge } from '@/components/ui/badge';
import { isOverdue } from '@/lib/requests';
import { IconArrowDown, IconArrowUp } from '@/components/ui/icons';

function SortableHeader({
  field,
  label,
  sort,
  base,
  align = 'start',
}: {
  field: RequestSortField;
  label: string;
  sort: Sort;
  base: QueryObject;
  align?: 'start' | 'end';
}) {
  const active = sort.field === field;
  const next = nextSort(sort, field);
  const href = hrefWith('/requests', withParams(base, { sort: next.field, dir: next.direction, page: null }));

  return (
    <th
      scope="col"
      aria-sort={active ? (sort.direction === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`px-3 py-2.5 font-medium ${align === 'end' ? 'text-end' : 'text-start'}`}
    >
      <Link
        href={href}
        className={`group inline-flex items-center gap-1 rounded transition hover:text-fg ${
          active ? 'text-fg' : ''
        }`}
      >
        {label}
        {active ? (
          sort.direction === 'asc' ? (
            <IconArrowUp width={13} height={13} className="text-brand-600 dark:text-brand-300" />
          ) : (
            <IconArrowDown width={13} height={13} className="text-brand-600 dark:text-brand-300" />
          )
        ) : (
          <IconArrowDown
            width={13}
            height={13}
            className="text-faint-2 opacity-0 transition group-hover:opacity-100"
          />
        )}
      </Link>
    </th>
  );
}

export async function RequestsTable({
  rows,
  locale,
  sort,
  base,
}: {
  rows: RequestWithRelations[];
  locale: string;
  sort: Sort;
  base: QueryObject;
}) {
  const t = await getTranslations('columns');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');
  const tRequests = await getTranslations('requests');
  const tCommon = await getTranslations('common');

  return (
    <div
      role="region"
      aria-label={tRequests('tableLabel')}
      tabIndex={0}
      className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
    >
      <table className="w-full min-w-[54rem] border-collapse text-[13px]">
        <thead className="bg-canvas/80 text-[11.5px] text-muted-2">
          <tr>
            <SortableHeader field="title" label={t('title')} sort={sort} base={base} />
            <th scope="col" className="px-3 py-2.5 text-start font-medium">
              {t('client')}
            </th>
            <SortableHeader field="status" label={t('status')} sort={sort} base={base} />
            <SortableHeader field="priority" label={t('priority')} sort={sort} base={base} />
            <SortableHeader field="amount" label={t('amount')} sort={sort} base={base} align="end" />
            <SortableHeader field="due_date" label={t('dueDate')} sort={sort} base={base} />
            <th scope="col" className="px-3 py-2.5 text-start font-medium">
              {t('assignee')}
            </th>
            <SortableHeader field="updated_at" label={t('updatedAt')} sort={sort} base={base} />
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const overdue = isOverdue(row.due_date, row.status);

            return (
              <tr
                key={row.id}
                className="group relative border-t border-line-soft transition hover:bg-canvas/70"
              >
                <td className="px-3 py-2.5 text-start">
                  <Link
                    href={`/requests/${row.id}`}
                    className="block max-w-[22rem] truncate font-medium text-fg after:absolute after:inset-0 after:content-[''] group-hover:text-brand-700 dark:hover:text-brand-200"
                  >
                    <bdi>{row.title}</bdi>
                  </Link>
                </td>
                <td className="max-w-[14rem] truncate px-3 py-2.5 text-start text-muted">
                  <bdi>{row.client?.name ?? tCommon('none')}</bdi>
                </td>
                <td className="px-3 py-2.5 text-start">
                  <RequestStatusBadge status={row.status} label={tStatus(row.status)} />
                </td>
                <td className="px-3 py-2.5 text-start">
                  <PriorityLabel priority={row.priority} label={tPriority(row.priority)} />
                </td>
                <td className="nums px-3 py-2.5 text-end text-fg-3">
                  {formatAmount(row.amount, locale)}
                </td>
                <td className="px-3 py-2.5 text-start">
                  <span className={overdue ? 'nums text-rose-600 dark:text-rose-400' : 'nums text-muted'}>
                    {formatDate(row.due_date, locale)}
                  </span>
                  {overdue ? (
                    <span className="ms-1.5 rounded bg-rose-50 dark:bg-rose-500/10 px-1 py-0.5 text-[10.5px] font-medium text-rose-700 dark:text-rose-300">
                      {tRequests('overdue')}
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-2.5 text-start text-muted">
                  <bdi>{row.assignee?.full_name ?? tCommon('none')}</bdi>
                </td>
                <td className="nums px-3 py-2.5 text-muted-2">
                  {formatDate(row.updated_at, locale)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
