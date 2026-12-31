import { getTranslations } from 'next-intl/server';
import { getRepository, isSupabase } from '@/lib/data';
import { can } from '@/lib/auth/roles';
import { assignableRoles } from '@/lib/auth/roles-admin';
import { DEMO_PASSWORD, SUPABASE_DEMO_ACCOUNTS } from '@/lib/demo-accounts';
import { formatDateTime } from '@/lib/format';
import { Card, PageHeader } from '@/components/ui/page-header';
import { Badge } from '@/components/ui/badge';
import { RoleEditor } from '@/components/records/role-editor';

const ROLE_TONE = {
  manager: 'violet',
  employee: 'sky',
  viewer: 'slate',
} as const;

/**
 * Users and roles. Manager only.
 *
 * The same guard as the audit log: a non-manager gets the restricted card
 * instead of the table, and the server action behind the controls refuses the
 * write even if the form is posted by hand.
 */
export default async function UsersPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations('users');
  const tRoles = await getTranslations('roles');

  const repo = getRepository();
  const user = await repo.getCurrentUser();

  if (!can(user.role, 'users.manage')) {
    return (
      <div>
        <PageHeader title={t('title')} subtitle={t('subtitle')} />
        <Card className="p-6">
          <p className="text-[13px] text-muted">{t('restricted')}</p>
        </Card>
      </div>
    );
  }

  const profiles = (await repo.listProfiles()).slice().sort((a, b) => {
    if (a.role !== b.role) return a.role === 'manager' ? -1 : b.role === 'manager' ? 1 : 0;
    return a.full_name.localeCompare(b.full_name, 'ar');
  });

  return (
    <div>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />

      <Card>
        <div
          role="region"
          aria-label={t('tableLabel')}
          tabIndex={0}
          className="overflow-x-auto focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
        >
        <table className="w-full min-w-[46rem] border-collapse text-start">
          <thead>
            <tr className="border-b border-line bg-canvas/80">
              {[t('name'), t('email'), t('role'), t('roleChanged'), ''].map((label, index) => (
                <th
                  key={index}
                  scope="col"
                  className="px-3 py-2.5 text-start text-[11.5px] font-semibold text-muted"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line-soft">
            {profiles.map((profile) => {
              const isSelf = profile.id === user.id;
              const roles = assignableRoles(user, profile, profiles);
              const changed = profile.role_changed_at !== profile.created_at;

              return (
                <tr
                  key={profile.id}
                  data-testid={`user-row-${profile.email}`}
                  className={isSelf ? 'bg-brand-50/40 dark:bg-brand-500/10' : undefined}
                >
                  <td className="px-3 py-2.5">
                    <span className="flex items-center gap-2">
                      <span className="text-[13px] font-medium text-fg">
                        <bdi>{profile.full_name}</bdi>
                      </span>
                      {isSelf ? (
                        <span
                          data-testid="self-marker"
                          className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[10.5px] font-semibold text-white"
                        >
                          {t('you')}
                        </span>
                      ) : null}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[12.5px] text-muted">
                    <bdi>{profile.email}</bdi>
                  </td>
                  <td className="px-3 py-2.5">
                    <Badge tone={ROLE_TONE[profile.role]}>{tRoles(profile.role)}</Badge>
                  </td>
                  <td className="nums px-3 py-2.5 text-[12px] text-muted-2">
                    {changed ? (
                      formatDateTime(profile.role_changed_at, locale)
                    ) : (
                      <span className="text-faint">{t('never')}</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5">
                    <RoleEditor
                      userId={profile.id}
                      userName={profile.full_name}
                      accountKey={profile.email}
                      currentRole={profile.role}
                      roles={roles}
                      locale={locale}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
      </Card>

      <p className="mt-3 rounded-lg border border-line bg-canvas px-3 py-2 text-[11.5px] leading-relaxed text-muted">
        {t('rules')}
      </p>

      {/* Manager-only by position: this block sits inside the guarded branch, so
          it never reaches the sign-in screen or an employee/viewer. It lists the
          Supabase accounts, so it only makes sense when those are the accounts. */}
      {isSupabase() ? (
      <Card className="mt-3 p-3.5">
        <p className="text-[12px] font-semibold text-fg-3">{t('demoTitle')}</p>
        <ul className="mt-1.5 flex flex-col gap-1">
          {SUPABASE_DEMO_ACCOUNTS.filter((account) => account.role !== 'manager').map((account) => (
            <li key={account.email} className="flex flex-wrap items-center gap-2">
              <bdi className="nums text-[12.5px] text-fg-2">{account.email}</bdi>
              <Badge tone={ROLE_TONE[account.role]}>{tRoles(account.role)}</Badge>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-[11.5px] text-muted-2">
          {t('demoPassword')}{' '}
          <bdi className="nums font-medium text-fg-3">{DEMO_PASSWORD}</bdi>
        </p>
      </Card>
      ) : null}
    </div>
  );
}
