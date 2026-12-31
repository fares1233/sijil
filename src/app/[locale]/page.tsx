import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getRepository } from '@/lib/data';
import { REQUEST_STATUSES, PRIORITIES } from '@/lib/data/types';
import { formatAmount, formatDateTime, formatNumber } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui/page-header';
import { RequestStatusBadge } from '@/components/ui/badge';
import { IconChevron } from '@/components/ui/icons';
import { DonutChart } from '@/components/charts/donut-chart';
import { RevenueChart } from '@/components/charts/revenue-chart';
import { TrendChart } from '@/components/charts/trend-chart';
import { TopClientsChart } from '@/components/charts/top-clients-chart';
import { PRIORITY_COLORS, STATUS_COLORS } from '@/lib/chart-colors';

export default async function DashboardPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('dashboard');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');
  const tCommon = await getTranslations('common');

  const repo = getRepository();
  const [stats, recent, user, perDay, topClients, revenue] = await Promise.all([
    repo.getStats(),
    repo.listRequests({ page: 1, pageSize: 6, sort: { field: 'updated_at', direction: 'desc' } }),
    repo.getCurrentUser(),
    repo.getRequestsByDay(30),
    repo.getTopClients(5),
    repo.getRevenue(12),
  ]);

  const cards = [
    { label: t('openRequests'), value: stats.openRequests, tone: 'default' as const },
    { label: t('overdue'), value: stats.overdueRequests, tone: 'alert' as const },
    { label: t('closed'), value: stats.closedRequests, tone: 'default' as const },
    { label: t('totalRequests'), value: stats.totalRequests, tone: 'default' as const },
    { label: t('totalClients'), value: stats.totalClients, tone: 'default' as const },
  ];

  const statusData = REQUEST_STATUSES.map((status) => ({
    key: status,
    label: tStatus(status),
    value: stats.byStatus[status] ?? 0,
    color: STATUS_COLORS[status],
  }));

  const priorityData = PRIORITIES.map((priority) => ({
    key: priority,
    label: tPriority(priority),
    value: stats.byPriority[priority] ?? 0,
    color: PRIORITY_COLORS[priority],
  }));

  return (
    <div>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-card border border-line bg-surface p-3.5 shadow-[0_1px_2px_rgba(15,28,33,0.04)]"
          >
            <p className="text-[11.5px] font-medium text-muted-2">{card.label}</p>
            <p
              className={`nums mt-1.5 text-[19px] font-bold ${
                card.tone === 'alert' && card.value > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-fg'
              }`}
            >
              {formatNumber(card.value, locale)}
            </p>
          </div>
        ))}
      </div>

      {/* Money on the books: three figures and the twelve-month shape. */}
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-4" id="revenue">
          <h2 className="text-[13.5px] font-semibold text-fg">{t('revenueTitle')}</h2>
          <dl className="mt-3 space-y-2.5" data-testid="revenue-figures">
            <div>
              <dt className="text-[11.5px] text-muted-2">{t('revenueRealised')}</dt>
              <dd className="nums text-[19px] font-bold text-fg">
                {formatAmount(revenue.realised, locale)}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-2 border-t border-line-soft pt-2.5">
              <div>
                <dt className="text-[11px] text-muted-2">{t('revenuePipeline')}</dt>
                <dd className="nums text-[14px] font-semibold text-fg-2">
                  {formatAmount(revenue.pipeline, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-2">{t('revenueAverage')}</dt>
                <dd className="nums text-[14px] font-semibold text-fg-2">
                  {formatAmount(revenue.average, locale)}
                </dd>
              </div>
            </div>
          </dl>
          <p className="mt-2.5 text-[11px] leading-relaxed text-muted-2">{t('revenueNote')}</p>
        </Card>

        <Card className="p-4 lg:col-span-2">
          <RevenueChart
            testId="chart-revenue"
            title={t('revenueByMonth')}
            subtitle={t('revenueMonths12')}
            data={revenue.byMonth}
            locale={locale}
          />
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <h2 className="text-[13.5px] font-semibold text-fg">{t('assignedToMe')}</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { label: t('mineOpen'), value: stats.assignedToMe.open },
              { label: t('mineOverdue'), value: stats.assignedToMe.overdue, alert: true },
              { label: t('mineTotal'), value: stats.assignedToMe.total },
            ].map((item) => (
              <div key={item.label} className="rounded-lg bg-canvas px-2.5 py-2">
                <p className="text-[11px] text-muted-2">{item.label}</p>
                <p
                  className={`nums text-[16px] font-bold ${
                    item.alert && item.value > 0 ? 'text-rose-600 dark:text-rose-400' : 'text-fg'
                  }`}
                >
                  {formatNumber(item.value, locale)}
                </p>
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-[11.5px] text-muted-2">
            {t('assignedToMeHint', { total: stats.assignedToMe.total })}
          </p>
          <Link
            href={`/requests?assignee=${user.id}`}
            className="mt-2 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-700 dark:text-brand-300 hover:text-brand-800 dark:hover:text-brand-200"
          >
            {t('viewMine')}
            <IconChevron width={14} height={14} className="rtl:-scale-x-100" />
          </Link>
        </Card>

        <Card className="p-4">
          <DonutChart
            testId="chart-status"
            title={t('chartsStatusTitle')}
            data={statusData}
            locale={locale}
            unitSuffix={t('chartsRequests')}
          />
        </Card>

        <Card className="p-4">
          <DonutChart
            testId="chart-priority"
            title={t('chartsPriorityTitle')}
            data={priorityData}
            locale={locale}
            unitSuffix={t('chartsRequests')}
          />
          <p className="nums mt-3 border-t border-line-soft pt-2.5 text-[11.5px] text-muted-2">
            {t('totalAmount')}: {formatAmount(stats.totalAmount, locale)}
          </p>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <TrendChart
            testId="chart-trend"
            title={t('chartsTrendTitle')}
            subtitle={t('chartsLast30')}
            data={perDay}
            locale={locale}
            unitSuffix={t('chartsRequests')}
          />
        </Card>

        <Card className="p-4">
          <TopClientsChart
            testId="chart-clients"
            title={t('chartsClientsTitle')}
            data={topClients}
            locale={locale}
          />
        </Card>
      </div>

      <Card className="mt-4">
        <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
          <h2 className="text-[13.5px] font-semibold text-fg">{t('recentlyChanged')}</h2>
          <Link
            href="/requests?sort=updated_at&dir=desc"
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-700 dark:text-brand-300 hover:text-brand-800 dark:hover:text-brand-200"
          >
            {t('viewAll')}
            <IconChevron width={14} height={14} className="rtl:-scale-x-100" />
          </Link>
        </div>
        <ul className="divide-y divide-line-soft">
          {recent.rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/requests/${row.id}`}
                className="flex items-center gap-3 px-4 py-2.5 transition hover:bg-canvas"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium text-fg">
                    <bdi>{row.title}</bdi>
                  </span>
                  <span className="block truncate text-[12px] text-muted-2">
                    <bdi>{row.client?.name ?? tCommon('none')}</bdi>
                  </span>
                </span>
                <span className="nums hidden text-[12px] text-muted-2 sm:block">
                  {formatDateTime(row.updated_at, locale)}
                </span>
                <RequestStatusBadge status={row.status} label={tStatus(row.status)} />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
