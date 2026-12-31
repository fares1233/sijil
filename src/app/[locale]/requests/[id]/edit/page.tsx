import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { PRIORITIES, REQUEST_STATUSES } from '@/lib/data/types';
import { PageHeader, Card } from '@/components/ui/page-header';
import { RequestForm } from '@/components/records/request-form';

export default async function EditRequestPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  const t = await getTranslations('requests');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');

  const repo = getRepository();
  const [user, record] = await Promise.all([repo.getCurrentUser(), repo.getRequest(id)]);
  if (!can(user.role, 'requests.write')) redirect({ href: `/requests/${id}`, locale });
  if (!record) notFound();

  const [clients, profiles] = await Promise.all([
    repo.listClients({ page: 1, pageSize: 200 }),
    repo.listProfiles(),
  ]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('editTitle')} subtitle={record.title} />
      <Card className="p-4 sm:p-5">
        <RequestForm
          mode="edit"
          locale={locale}
          initial={{
            id: record.id,
            title: record.title,
            description: record.description,
            client_id: record.client_id,
            status: record.status,
            priority: record.priority,
            amount: record.amount,
            due_date: record.due_date,
            assignee_id: record.assignee_id,
          }}
          clients={clients.rows.map((client) => ({ value: client.id, label: client.name }))}
          assignees={profiles
            .filter((profile) => profile.role !== 'viewer')
            .map((profile) => ({ value: profile.id, label: profile.full_name }))}
          statuses={REQUEST_STATUSES.map((status) => ({ value: status, label: tStatus(status) }))}
          priorities={PRIORITIES.map((priority) => ({
            value: priority,
            label: tPriority(priority),
          }))}
        />
      </Card>
    </div>
  );
}
