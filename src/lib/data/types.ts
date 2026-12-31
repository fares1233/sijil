/**
 * Domain types for Sijil.
 *
 * They mirror the five tables in supabase/schema.sql (profiles, clients, requests,
 * comments, audit_log) one to one, so the Supabase implementation and the mock
 * share the same shapes and no component ever learns where the data came from.
 */

export type Role = 'manager' | 'employee' | 'viewer';
export type RequestStatus = 'new' | 'in_progress' | 'waiting' | 'done' | 'canceled';
export type Priority = 'low' | 'normal' | 'high';
export type ClientStatus = 'active' | 'paused' | 'archived';
export type AuditAction = 'insert' | 'update' | 'delete';
export type AuditTable = 'clients' | 'requests';

export const ROLES: readonly Role[] = ['manager', 'employee', 'viewer'];
export const REQUEST_STATUSES: readonly RequestStatus[] = [
  'new',
  'in_progress',
  'waiting',
  'done',
  'canceled',
];
export const PRIORITIES: readonly Priority[] = ['low', 'normal', 'high'];
export const CLIENT_STATUSES: readonly ClientStatus[] = ['active', 'paused', 'archived'];
export const AUDIT_ACTIONS: readonly AuditAction[] = ['insert', 'update', 'delete'];

/** `profiles`. In Supabase `id` is the `auth.users` id and `email` comes from it. */
export interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: Role;
  locale: 'ar' | 'en';
  created_at: string;
  /** When the role last changed. Set by the database trigger, never by the client. */
  role_changed_at: string;
}

/** `clients` */
export interface Client {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  status: ClientStatus;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

/** `requests` */
export interface RequestRecord {
  id: string;
  client_id: string;
  title: string;
  description: string | null;
  status: RequestStatus;
  priority: Priority;
  amount: number | null;
  due_date: string | null;
  assignee_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  /**
   * When the request reached Done, stamped by the database trigger
   * (`stamp_closed_at` in supabase/schema.sql); null while it is open. The app
   * never writes it, and revenue months are filed under it.
   */
  closed_at: string | null;
}

export type PersonRef = Pick<Profile, 'id' | 'full_name'> | null;
export type ClientRef = Pick<Client, 'id' | 'name'> | null;

/** A request row with the joined columns the table and detail page display. */
export interface RequestWithRelations extends RequestRecord {
  client: ClientRef;
  assignee: PersonRef;
}

/** `audit_log`. `before`/`after` are the full row as jsonb. */
export interface AuditEntry {
  id: number;
  table_name: AuditTable;
  record_id: string;
  action: AuditAction;
  actor_id: string | null;
  actor_email: string | null;
  changed_at: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  changed_fields: string[];
}

export interface AuditEntryWithActor extends AuditEntry {
  actor_name: string | null;
}

/** `comments`: an append-only thread on a request. */
export interface Comment {
  id: string;
  request_id: string;
  author_id: string | null;
  author_name: string | null;
  body: string;
  created_at: string;
}

export type RequestSortField =
  | 'created_at'
  | 'updated_at'
  | 'due_date'
  | 'amount'
  | 'title'
  | 'status'
  | 'priority';

export type SortDirection = 'asc' | 'desc';

export interface Sort {
  field: RequestSortField;
  direction: SortDirection;
}

export interface Paginated<T> {
  rows: T[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

export interface RequestQuery {
  search?: string;
  status?: RequestStatus[];
  priority?: Priority[];
  clientId?: string;
  assigneeId?: string;
  sort?: Sort;
  page: number;
  pageSize: number;
}

export interface ClientQuery {
  search?: string;
  status?: ClientStatus[];
  page: number;
  pageSize: number;
}

export interface AuditQuery {
  table?: AuditTable;
  action?: AuditAction;
  recordId?: string;
  page: number;
  pageSize: number;
}

export interface RequestInput {
  title: string;
  description: string | null;
  client_id: string;
  status: RequestStatus;
  priority: Priority;
  amount: number | null;
  due_date: string | null;
  assignee_id: string | null;
}

export interface ClientInput {
  name: string;
  phone: string | null;
  email: string | null;
  city: string | null;
  status: ClientStatus;
  notes: string | null;
}

/** Statuses still in play. `done` and `canceled` are the closed ones. */
export const OPEN_STATUSES: RequestStatus[] = ['new', 'in_progress', 'waiting'];

/**
 * Money, read from the requests themselves. There is no cost data in the
 * system, so this is revenue, not profit.
 */
export interface RevenueSummary {
  /** Amount on the requests that are done: money already earned. */
  realised: number;
  /** Amount on the requests that are not closed yet: work still to earn. */
  pipeline: number;
  /** Mean amount across the requests that carry one (null amounts excluded). */
  average: number;
  /** Realised revenue per month, oldest first, always one entry per month. */
  byMonth: { month: string; total: number }[];
}

export interface DashboardStats {
  totalRequests: number;
  openRequests: number;
  overdueRequests: number;
  closedRequests: number;
  totalClients: number;
  totalAmount: number;
  /** Counts per status, every status present even at zero. */
  byStatus: Record<RequestStatus, number>;
  /** Counts per priority, every priority present even at zero. */
  byPriority: Record<Priority, number>;
  /** Work assigned to the signed-in user. */
  assignedToMe: { total: number; open: number; overdue: number };
}
