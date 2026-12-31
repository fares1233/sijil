import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { formatDateTime } from '@/lib/format';
import { baseParams, parseAuditQuery, type RawSearchParams } from '@/lib/params';
import { Card, PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { Badge } from '@/components/ui/badge';
import { ListFilters } from '@/components/records/list-filters';
import { Pagination } from '@/components/records/pagination';
import { AuditDiff, FIELD_LABEL } from '@/components/records/audit-diff';

const ACTION_TONE = {
  insert: 'emerald',
  update: 'sky',
  delete: 'rose',
} as const;

export default async function AuditPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations('audit');
  const tColumns = await getTranslations('columns');
  const tCommon = await getTranslations('common');

  const repo = getRepository();
  const user = await repo.getCurrentUser();

  if (!can(user.role, 'audit.read')) {
    return (
      <div>
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <Card className="p-6">
          <p className="text-[13px] text-muted">{t('restricted')}</p>
        </Card>
      </div>
    );
  }

  const query = parseAuditQuery(sp);
  const base = baseParams(sp);
  const [result, profiles, clients] = await Promise.all([
    repo.listAudit(query),
    repo.listProfiles(),
    repo.listClients({ page: 1, pageSize: 500 }),
  ]);

  // Names for the ids the diff can contain, so a reader never sees a uuid.
  const names: Record<string, string> = {};
  for (const profile of profiles) names[profile.id] = profile.full_name;
  for (const client of clients.rows) names[client.id] = client.name;

  /** `status, amount` -> "الحالة، المبلغ": the same labels the diff table uses. */
  const changedLabels = (fields: string[]) =>
    fields
      .filter((field) => field !== 'updated_at')
      .map((field) => {
        const key = FIELD_LABEL[field];
        return key ? tColumns(key as 'title') : field;
      })
      .join(locale === 'ar' ? '، ' : ', ');

  const actionLabel = (action: 'insert' | 'update' | 'delete') =>
    t(action === 'insert' ? 'actionInsert' : action === 'update' ? 'actionUpdate' : 'actionDelete');

  return (
    <div>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <Card>
        <ListFilters
          searchPlaceholder={t('subtitle')}
          selects={[
            {
              name: 'table',
              label: t('filterTable'),
              options: [
                { value: 'requests', label: t('tableRequests') },
                { value: 'clients', label: t('tableClients') },
              ],
            },
            {
              name: 'action',
              label: t('filterAction'),
              options: (['insert', 'update', 'delete'] as const).map((action) => ({
                value: action,
                label: actionLabel(action),
              })),
            },
          ]}
        />

        {result.rows.length === 0 ? (
          <EmptyState title={t('emptyTitle')} body={t('emptyBody')} />
        ) : (
          <>
            <div
              role="region"
              aria-label={t('tableLabel')}
              tabIndex={0}
              className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
            >
              <table className="w-full min-w-[46rem] border-collapse text-[13px]">
                <thead className="bg-canvas/80 text-[11.5px] text-muted-2">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('when')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('actor')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('action')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('table')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('record')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('changed')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((entry) => (
                    <tr key={entry.id} className="border-t border-line-soft hover:bg-canvas/70">
                      <td className="nums whitespace-nowrap px-3 py-2.5 text-muted-2">
                        {formatDateTime(entry.changed_at, locale)}
                      </td>
                      <td className="px-3 py-2.5 text-start text-fg-2">
                        <bdi>{entry.actor_name ?? entry.actor_email ?? t('system')}</bdi>
                      </td>
                      <td className="px-3 py-2.5">
                        <Badge tone={ACTION_TONE[entry.action]}>{actionLabel(entry.action)}</Badge>
                      </td>
                      <td className="px-3 py-2.5 text-muted">
                        {entry.table_name === 'requests' ? t('tableRequests') : t('tableClients')}
                      </td>
                      <td className="px-3 py-2.5">
                        {entry.table_name === 'requests' ? (
                          <Link
                            href={`/requests/${entry.record_id}`}
                            className="font-mono text-[11.5px] text-brand-700 dark:text-brand-300 hover:underline"
                          >
                            {entry.record_id.slice(0, 8)}
                          </Link>
                        ) : (
                          <span className="font-mono text-[11.5px] text-muted-2">
                            {entry.record_id.slice(0, 8)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {entry.changed_fields.length > 0 ? (
                          <div className="flex flex-col">
                            <span className="text-[11.5px] text-muted">
                              {changedLabels(entry.changed_fields)}
                            </span>
                            <AuditDiff entry={entry} locale={locale} names={names} />
                          </div>
                        ) : (
                          <span className="text-[12px] text-faint">{t('noChanges')}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-line-soft px-3 py-2.5 text-[12px] text-muted-2">
              <span className="nums">{tCommon('results', { count: result.total })}</span>
            </div>
            <Pagination
              pathname="/audit"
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
