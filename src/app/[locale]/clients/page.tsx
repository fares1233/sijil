import { getTranslations } from 'next-intl/server';
import { getRepository } from '@/lib/data';
import { CLIENT_STATUSES } from '@/lib/data/types';
import { baseParams, parseClientQuery, type RawSearchParams } from '@/lib/params';
import { Card, PageHeader } from '@/components/ui/page-header';
import { EmptyState } from '@/components/ui/empty-state';
import { ClientStatusBadge } from '@/components/ui/badge';
import { ListFilters } from '@/components/records/list-filters';
import { Pagination } from '@/components/records/pagination';
import { formatDate } from '@/lib/format';

export default async function ClientsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<RawSearchParams>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  const t = await getTranslations('clients');
  const tStatus = await getTranslations('clientStatus');
  const tColumns = await getTranslations('columns');
  const tCommon = await getTranslations('common');

  const query = parseClientQuery(sp);
  const base = baseParams(sp);
  const result = await getRepository().listClients(query);

  return (
    <div>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <Card>
        <ListFilters
          searchPlaceholder={t('searchPlaceholder')}
          selects={[
            {
              name: 'status',
              label: t('filterStatus'),
              options: CLIENT_STATUSES.map((status) => ({ value: status, label: tStatus(status) })),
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
              <table className="w-full min-w-[44rem] border-collapse text-[13px]">
                <thead className="bg-canvas/80 text-[11.5px] text-muted-2">
                  <tr>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('client')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('city')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('phone')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('email')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('status')}
                    </th>
                    <th scope="col" className="px-3 py-2.5 text-start font-medium">
                      {tColumns('createdAt')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {result.rows.map((client) => (
                    <tr key={client.id} className="border-t border-line-soft hover:bg-canvas/70">
                      <td className="px-3 py-2.5 text-start font-medium text-fg">
                        <bdi>{client.name}</bdi>
                      </td>
                      <td className="px-3 py-2.5 text-start text-muted">
                        <bdi>{client.city ?? tCommon('none')}</bdi>
                      </td>
                      <td className="ltr-isolate px-3 py-2.5 text-muted">
                        {client.phone ?? tCommon('none')}
                      </td>
                      <td className="ltr-isolate px-3 py-2.5 text-muted">
                        {client.email ?? tCommon('none')}
                      </td>
                      <td className="px-3 py-2.5">
                        <ClientStatusBadge status={client.status} label={tStatus(client.status)} />
                      </td>
                      <td className="nums px-3 py-2.5 text-muted-2">
                        {formatDate(client.created_at, locale)}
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
              pathname="/clients"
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
