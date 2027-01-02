import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { PRIORITIES, REQUEST_STATUSES } from '@/lib/data/types';
import {
  baseParams,
  hasFilters,
  parseRequestQuery,
  type RawSearchParams,
} from '@/lib/params';
import { formatNumber } from '@/lib/format';
import { PageHeader, Card } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { RequestFilters } from '@/components/records/filters';
import { RequestsTable } from '@/components/records/table';
import { Pagination } from '@/components/records/pagination';
import { ExportButton } from '@/components/records/export-button';
import { IconPlus } from '@/components/ui/icons';

export default async function RequestsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations('requests');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');
  const tPerm = await getTranslations('permissions');

  const query = parseRequestQuery(sp);
  const base = baseParams(sp);
  const repo = getRepository();

  const [result, user, clientList, profiles] = await Promise.all([
    repo.listRequests(query),
    repo.getCurrentUser(),
    repo.listClients({ page: 1, pageSize: 200 }),
    repo.listProfiles(),
  ]);

  const canWrite = can(user.role, 'requests.write');
  const canExport = can(user.role, 'data.export');

  const exportHref = (format: 'csv' | 'excel') =>
    `/api/export/requests?${new URLSearchParams({ ...base, locale, format }).toString()}`;
  const filtered = hasFilters(sp);
  const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = Math.min(result.page * result.pageSize, result.total);

  return (
    <div>
      <PageHeader
        title={t('title')}
        subtitle={t('subtitle')}
        actions={
          <>
            {canExport ? (
              <div className="flex items-center gap-1.5">
                <ExportButton
                  href={exportHref('csv')}
                  label={t('export')}
                  fallbackName={`sijil-requests-${new Date().toISOString().slice(0, 10)}.csv`}
                  className="rounded-lg border border-line bg-surface px-2.5 py-2 text-[12.5px] font-medium text-fg-3 shadow-sm transition hover:border-line-strong hover:text-fg"
                />
                <ExportButton
                  href={exportHref('excel')}
                  label={t('exportExcel')}
                  fallbackName={`sijil-requests-${new Date().toISOString().slice(0, 10)}.xlsx`}
                  className="rounded-lg border border-line bg-surface px-2.5 py-2 text-[12.5px] font-medium text-fg-3 shadow-sm transition hover:border-line-strong hover:text-fg"
                />
              </div>
            ) : null}
            {canWrite ? (
              <Link
                href="/requests/new"
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-brand-700"
              >
                <IconPlus width={16} height={16} />
                {t('new')}
              </Link>
            ) : null}
          </>
        }
      />

      {!canWrite ? (
        <p className="mb-4 rounded-lg border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-3 py-2 text-[12.5px] text-amber-900 dark:text-amber-200">
          {tPerm('readOnly')}
        </p>
      ) : null}

      <Card>
        <RequestFilters
          statuses={REQUEST_STATUSES.map((status) => ({ value: status, label: tStatus(status) }))}
          priorities={PRIORITIES.map((priority) => ({
            value: priority,
            label: tPriority(priority),
          }))}
          clients={clientList.rows.map((client) => ({ value: client.id, label: client.name }))}
          assignees={profiles
            .filter((profile) => profile.role !== 'viewer')
            .map((profile) => ({ value: profile.id, label: profile.full_name }))}
        />

        {result.rows.length === 0 ? (
          <EmptyState
            title={filtered ? t('emptyTitle') : t('emptyAllTitle')}
            body={filtered ? t('emptyBody') : t('emptyAllBody')}
            action={
              canWrite && !filtered ? (
                <Link
                  href="/requests/new"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-3 py-2 text-[13px] font-medium text-white hover:bg-brand-700"
                >
                  <IconPlus width={16} height={16} />
                  {t('new')}
                </Link>
              ) : null
            }
          />
        ) : (
          <>
            <RequestsTable
              rows={result.rows}
              locale={locale}
              sort={query.sort ?? { field: 'created_at', direction: 'desc' }}
              base={base}
            />
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft px-3 py-2.5">
              {/* The page number is stated once, by <Pagination> below: this row used
                  to repeat it in a second format ("صفحة 1 / 24" next to "صفحة 1 من 24"). */}
              <p className="nums text-[12px] text-muted-2">
                {t('showing', {
                  from: formatNumber(from, locale),
                  to: formatNumber(to, locale),
                  total: formatNumber(result.total, locale),
                })}
              </p>
            </div>
            <Pagination
              pathname="/requests"
              page={result.page}
              pageCount={result.pageCount}
              base={base}
            />
          </>
        )}
      </Card>
    </div>
  );
}
