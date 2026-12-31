import { getTranslations } from 'next-intl/server';
import { buildChangeRows } from '@/lib/audit-diff';
import type { AuditEntryWithActor, Priority, RequestStatus } from '@/lib/data/types';

/** Which `columns` message labels a database field. Unknown fields show as-is. */
export const FIELD_LABEL: Record<string, string> = {
  title: 'title',
  description: 'description',
  client_id: 'client',
  status: 'status',
  priority: 'priority',
  amount: 'amount',
  due_date: 'dueDate',
  assignee_id: 'assignee',
  created_by: 'actor',
  created_at: 'createdAt',
  closed_at: 'closedAt',
  name: 'name',
  city: 'city',
  phone: 'phone',
  email: 'email',
  notes: 'notes',
};

/**
 * The old and new value of every field an audit row changed.
 *
 * A `<details>` element, so it opens without any JavaScript and reads correctly
 * in both directions: the table is a normal table, and RTL comes from the
 * document. The old value is muted and struck, the new one is emphasised.
 */
export async function AuditDiff({
  entry,
  locale,
  names,
}: {
  entry: AuditEntryWithActor;
  locale: string;
  names: Record<string, string>;
}) {
  const t = await getTranslations('audit');
  const tColumns = await getTranslations('columns');
  const tStatus = await getTranslations('requestStatus');
  const tPriority = await getTranslations('priority');

  const { rows, updatedAt } = buildChangeRows(entry, {
    locale,
    statusLabel: (value) => tStatus(value as RequestStatus),
    priorityLabel: (value) => tPriority(value as Priority),
    names,
  });

  if (rows.length === 0 && !updatedAt) return null;

  const label = (field: string) => {
    const key = FIELD_LABEL[field];
    return key ? tColumns(key as 'title') : field;
  };

  return (
    <details data-testid={`audit-diff-${entry.id}`} className="mt-1">
      <summary className="cursor-pointer list-none text-[11.5px] font-medium text-brand-700 dark:text-brand-300 hover:text-brand-800 dark:hover:text-brand-200">
        {t('showDiff')}
      </summary>

      {rows.length > 0 ? (
        <div className="mt-1.5 overflow-x-auto rounded-lg border border-line">
          <table className="w-full border-collapse text-[11.5px]">
            <thead className="bg-canvas text-muted-2">
              <tr>
                <th scope="col" className="px-2 py-1.5 text-start font-medium">
                  {t('field')}
                </th>
                <th scope="col" className="px-2 py-1.5 text-start font-medium">
                  {t('before')}
                </th>
                <th scope="col" className="px-2 py-1.5 text-start font-medium">
                  {t('after')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {rows.map((row) => (
                <tr key={row.field} data-field={row.field}>
                  <td className="whitespace-nowrap px-2 py-1.5 font-medium text-muted">
                    {label(row.field)}
                  </td>
                  <td
                    data-testid={`before-${row.field}`}
                    className={`px-2 py-1.5 ${
                      row.beforeEmpty
                        ? 'text-faint'
                        : 'text-muted-2 line-through decoration-slate-300 dark:decoration-slate-500'
                    }`}
                  >
                    <bdi>{row.before}</bdi>
                  </td>
                  <td
                    data-testid={`after-${row.field}`}
                    className="px-2 py-1.5 font-semibold text-fg"
                  >
                    <bdi>{row.after}</bdi>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {updatedAt ? (
        <p className="nums mt-1 text-[11px] text-faint">
          {t('updatedAtNote', { when: updatedAt })}
        </p>
      ) : null}
    </details>
  );
}
