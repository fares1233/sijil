import { formatAmount, formatDate, formatDateTime } from './format';
import type { AuditEntry } from './data/types';

/**
 * Turn one audit row into the rows a person can read.
 *
 * The trigger stores the whole row before and after as jsonb, so the UI has the
 * raw values. This module is the one place that decides how each field reads:
 * statuses and priorities through the app's own labels in the current locale,
 * amounts as EGP, dates in the app's format, empty values as a dash, and ids
 * through a name lookup so a reader sees "مريم عبد الرحمن" instead of a uuid.
 *
 * `updated_at` is not a field a reader cares about in a change list - it moves
 * with every edit - so it is pulled out and shown once as a timestamp.
 */
export type ChangeRow = {
  field: string;
  before: string;
  after: string;
  /** Raw old value is empty or missing, so the cell reads as a dash. */
  beforeEmpty: boolean;
  afterEmpty: boolean;
};

export type ChangeLookups = {
  locale: string;
  statusLabel?: (value: string) => string;
  priorityLabel?: (value: string) => string;
  /** id -> display name, for assignee_id, client_id and created_by. */
  names?: Record<string, string>;
};

const DASH = '—';

function raw(value: unknown): unknown {
  return value === undefined ? null : value;
}

function isEmpty(value: unknown) {
  return value === null || value === undefined || value === '';
}

function display(field: string, value: unknown, lookups: ChangeLookups): string {
  if (isEmpty(value)) return DASH;

  switch (field) {
    case 'status':
      return lookups.statusLabel ? lookups.statusLabel(String(value)) : String(value);
    case 'priority':
      return lookups.priorityLabel ? lookups.priorityLabel(String(value)) : String(value);
    case 'amount': {
      const amount = Number(value);
      return Number.isFinite(amount) ? formatAmount(amount, lookups.locale) : String(value);
    }
    case 'due_date':
      return formatDate(String(value), lookups.locale);
    case 'created_at':
    case 'updated_at':
    case 'closed_at':
      return formatDateTime(String(value), lookups.locale);
    case 'assignee_id':
    case 'client_id':
    case 'created_by':
      return lookups.names?.[String(value)] ?? String(value);
    default:
      if (typeof value === 'object') return JSON.stringify(value);
      return String(value);
  }
}

export function buildChangeRows(
  entry: Pick<AuditEntry, 'changed_fields' | 'before' | 'after'>,
  lookups: ChangeLookups,
): { rows: ChangeRow[]; updatedAt: string | null } {
  const rows: ChangeRow[] = [];
  let updatedAt: string | null = null;

  for (const field of entry.changed_fields) {
    const before = raw(entry.before?.[field]);
    const after = raw(entry.after?.[field]);

    if (field === 'updated_at') {
      if (!isEmpty(after)) updatedAt = formatDateTime(String(after), lookups.locale);
      continue;
    }

    rows.push({
      field,
      before: display(field, before, lookups),
      after: display(field, after, lookups),
      beforeEmpty: isEmpty(before),
      afterEmpty: isEmpty(after),
    });
  }

  return { rows, updatedAt };
}
