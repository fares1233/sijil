import type {
  AuditAction,
  AuditTable,
  ClientQuery,
  ClientStatus,
  Priority,
  RequestQuery,
  RequestSortField,
  RequestStatus,
  SortDirection,
} from '@/lib/data/types';
import { AUDIT_ACTIONS, CLIENT_STATUSES, PRIORITIES, REQUEST_STATUSES } from '@/lib/data/types';

/** URL state helpers: one place that knows how filters map to the query string. */

export type RawSearchParams = Record<string, string | string[] | undefined>;
export type QueryObject = Record<string, string>;

export const PAGE_SIZE = 25;
export const AUDIT_PAGE_SIZE = 20;
export const CLIENT_PAGE_SIZE = 20;

export const SORT_FIELDS: readonly RequestSortField[] = [
  'created_at',
  'updated_at',
  'due_date',
  'amount',
  'title',
  'status',
  'priority',
];

function first(sp: RawSearchParams, key: string) {
  const value = sp[key];
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

export function parseList<T extends string>(raw: string, allowed: readonly T[]): T[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((item) => item.trim())
    .filter((item): item is T => (allowed as readonly string[]).includes(item));
}

export function parsePage(raw: string) {
  const value = Number.parseInt(raw, 10);
  return Number.isFinite(value) && value > 0 ? value : 1;
}

export function parseSort(sp: RawSearchParams): {
  field: RequestSortField;
  direction: SortDirection;
} {
  const field = first(sp, 'sort');
  const direction = first(sp, 'dir');
  return {
    field: (SORT_FIELDS as readonly string[]).includes(field)
      ? (field as RequestSortField)
      : 'created_at',
    direction: direction === 'asc' ? 'asc' : 'desc',
  };
}

export function parseRequestQuery(sp: RawSearchParams): RequestQuery {
  return {
    search: first(sp, 'q') || undefined,
    status: parseList<RequestStatus>(first(sp, 'status'), REQUEST_STATUSES),
    priority: parseList<Priority>(first(sp, 'priority'), PRIORITIES),
    clientId: first(sp, 'client') || undefined,
    assigneeId: first(sp, 'assignee') || undefined,
    sort: parseSort(sp),
    page: parsePage(first(sp, 'page')),
    pageSize: PAGE_SIZE,
  };
}

export function parseClientQuery(sp: RawSearchParams): ClientQuery {
  return {
    search: first(sp, 'q') || undefined,
    status: parseList<ClientStatus>(first(sp, 'status'), CLIENT_STATUSES),
    page: parsePage(first(sp, 'page')),
    pageSize: CLIENT_PAGE_SIZE,
  };
}

export function parseAuditQuery(sp: RawSearchParams) {
  const table = first(sp, 'table');
  const action = first(sp, 'action');
  return {
    table: table === 'clients' || table === 'requests' ? (table as AuditTable) : undefined,
    action: (AUDIT_ACTIONS as readonly string[]).includes(action)
      ? (action as AuditAction)
      : undefined,
    page: parsePage(first(sp, 'page')),
    pageSize: AUDIT_PAGE_SIZE,
  };
}

/** Current params as a plain string map, so a link can override one key. */
export function baseParams(sp: RawSearchParams): QueryObject {
  const out: QueryObject = {};
  for (const [key, value] of Object.entries(sp)) {
    const raw = Array.isArray(value) ? value[0] : value;
    if (raw) out[key] = raw;
  }
  return out;
}

export function withParams(
  base: QueryObject,
  overrides: Record<string, string | number | null | undefined>,
): QueryObject {
  const next: QueryObject = { ...base };
  for (const [key, value] of Object.entries(overrides)) {
    if (value === null || value === undefined || value === '') {
      delete next[key];
    } else {
      next[key] = String(value);
    }
  }
  return next;
}

/** Builds a locale-agnostic href: next-intl's Link adds the locale prefix. */
export function hrefWith(pathname: string, query: QueryObject) {
  const qs = new URLSearchParams(query).toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

/** Toggles a sortable column: same column flips direction, a new one starts fresh. */
export function nextSort(
  current: { field: RequestSortField; direction: SortDirection },
  field: RequestSortField,
): { field: RequestSortField; direction: SortDirection } {
  if (current.field === field) {
    return { field, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  }
  const descending: RequestSortField[] = ['created_at', 'updated_at', 'due_date', 'amount'];
  return { field, direction: descending.includes(field) ? 'desc' : 'asc' };
}

export function hasFilters(sp: RawSearchParams) {
  return Boolean(
    first(sp, 'q') ||
      first(sp, 'status') ||
      first(sp, 'priority') ||
      first(sp, 'client') ||
      first(sp, 'assignee'),
  );
}
