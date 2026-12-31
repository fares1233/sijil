import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { formatAmount, formatDate, formatDateTime, initials } from '@/lib/format';
import { PageHeader, Card } from '@/components/ui/page-header';
import { PriorityLabel, RequestStatusBadge } from '@/components/ui/badge';
import { DeleteRequestButton } from '@/components/records/delete-button';
import { CommentForm } from '@/components/records/comment-form';
import { buildTimeline } from '@/lib/timeline';
import { FIELD_LABEL } from '@/components/records/audit-diff';
import { IconChevron } from '@/components/ui/icons';

export default async function RequestDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const t = await getTranslations('requests');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');
  const tAudit = await getTranslations('audit');
  const tComments = await getTranslations('comments');
  const tCommon = await getTranslations('common');
  const tColumns = await getTranslations('columns');

  const repo = getRepository();
  const [record, user] = await Promise.all([repo.getRequest(id), repo.getCurrentUser()]);
  if (!record) notFound();

  const [comments, history] = await Promise.all([
    repo.listComments(record.id),
    repo.listAuditForRecord('requests', record.id, 20),
  ]);
  const canWrite = can(user.role, 'requests.write');
  const canDelete = can(user.role, 'requests.delete');

  const timeline = buildTimeline({
    comments,
    audit: history,
    role: user.role,
    fallbackAuthor: tCommon('none'),
  });

  const facts = [
    { label: t('amount'), value: formatAmount(record.amount, locale), numeric: true },
    { label: t('dueDate'), value: formatDate(record.due_date, locale), numeric: true },
    { label: t('assignee'), value: record.assignee?.full_name ?? tCommon('none') },
    { label: t('createdAt'), value: formatDate(record.created_at, locale), numeric: true },
    { label: t('updatedAt'), value: formatDateTime(record.updated_at, locale), numeric: true },
  ];

  return (
    <div>
      <Link
        href="/requests"
        className="mb-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-muted-2 transition hover:text-fg-2"
      >
        <IconChevron width={14} height={14} className="rotate-180 rtl:rotate-0" />
        {t('backToList')}
      </Link>

      <PageHeader
        title={record.title}
        actions={
          <>
            {canWrite ? (
              <Link
                href={`/requests/${record.id}/edit`}
                className="rounded-lg border border-line bg-surface px-3 py-2 text-[13px] font-medium text-fg-3 shadow-sm transition hover:border-line-strong hover:text-fg"
              >
                {tCommon('edit')}
              </Link>
            ) : null}
            {canDelete ? <DeleteRequestButton id={record.id} locale={locale} /> : null}
          </>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <RequestStatusBadge status={record.status} label={tStatus(record.status)} />
        <PriorityLabel priority={record.priority} label={tPriority(record.priority)} />
        {record.client ? (
          <span className="text-[12.5px] text-muted-2">· {record.client.name}</span>
        ) : null}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="border-b border-line-soft px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-fg">{t('description')}</h2>
          </div>
          <p className="px-4 py-4 text-[13.5px] leading-relaxed text-fg-3">
            {record.description ?? tCommon('none')}
          </p>
        </Card>

        <Card>
          <div className="border-b border-line-soft px-4 py-3">
            <h2 className="text-[13.5px] font-semibold text-fg">{t('details')}</h2>
          </div>
          <dl className="divide-y divide-line-soft">
            {facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline justify-between gap-3 px-4 py-2.5">
                <dt className="text-[12px] text-muted-2">{fact.label}</dt>
                <dd
                  className={`text-[12.5px] font-medium text-fg-2 ${fact.numeric ? 'nums' : ''}`}
                >
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      <Card className="mt-4" id="timeline">
        <div className="flex items-center justify-between border-b border-line-soft px-4 py-3">
          <h2 className="text-[13.5px] font-semibold text-fg">{t('timeline')}</h2>
          <span className="nums text-[11.5px] text-faint">{timeline.length}</span>
        </div>

        <div className="border-b border-line-soft px-4 py-3">
          <CommentForm requestId={record.id} locale={locale} canComment={canWrite} />
        </div>

        {timeline.length === 0 ? (
          <p className="px-4 py-4 text-[12.5px] text-muted-2">{t('timelineEmpty')}</p>
        ) : (
          <ol className="divide-y divide-line-soft">
            {timeline.map((item) => (
              <li
                key={`${item.kind}-${item.id}`}
                data-kind={item.kind}
                className="px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-subtle text-[10px] font-semibold text-muted">
                    {initials(item.author)}
                  </span>
                  <span className="text-[12.5px] font-medium text-fg">
                    <bdi>{item.author}</bdi>
                  </span>
                  {item.kind === 'comment' ? (
                    <span className="rounded bg-brand-50 dark:bg-brand-500/15 px-1.5 py-0.5 text-[10.5px] font-medium text-brand-700 dark:text-brand-300">
                      {tComments('posted')}
                    </span>
                  ) : (
                    <span className="text-[11.5px] text-muted-2">
                      {item.action === 'insert'
                        ? tComments('createdRequest')
                        : tComments('changedRequest')}
                    </span>
                  )}
                  <span className="nums ms-auto text-[11.5px] text-faint">
                    {formatDateTime(item.at, locale)}
                  </span>
                </div>

                {item.kind === 'comment' ? (
                  <p className="mt-1.5 text-[13px] leading-relaxed text-fg-3">
                    <bdi>{item.body}</bdi>
                  </p>
                ) : item.fields.length > 0 ? (
                  <p className="mt-1 text-[11.5px] text-muted-2">
                    {tAudit('changed')}:{' '}
                    <span className="text-muted">
                      {item.fields
                        .filter((field) => field !== 'updated_at')
                        .map((field) => {
                          const key = FIELD_LABEL[field];
                          return key ? tColumns(key as 'title') : field;
                        })
                        .join(locale === 'ar' ? '، ' : ', ')}
                    </span>
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
