import { getTranslations } from 'next-intl/server';
import { redirect } from '@/i18n/navigation';
import { getRepository } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { PRIORITIES, REQUEST_STATUSES } from '@/lib/data/types';
import { PageHeader, Card } from '@/components/ui/page-header';
import { RequestForm } from '@/components/records/request-form';

export default async function NewRequestPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('requests');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');

  const repo = getRepository();
  const user = await repo.getCurrentUser();
  if (!can(user.role, 'requests.write')) redirect({ href: '/requests', locale });

  const [clients, profiles] = await Promise.all([
    repo.listClients({ page: 1, pageSize: 200 }),
    repo.listProfiles(),
  ]);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title={t('newTitle')} />
      <Card className="p-4 sm:p-5">
        <RequestForm
          mode="create"
          locale={locale}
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
