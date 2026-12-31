import { summariseRevenue } from '@/lib/revenue';
import type { SijilRepository } from '../repository';
import type {
  AuditEntry,
  AuditEntryWithActor,
  Comment,
  AuditQuery,
  AuditTable,
  Client,
  ClientInput,
  ClientQuery,
  DashboardStats,
  Paginated,
  Profile,
  RequestInput,
  RequestQuery,
  RequestRecord,
  Priority,
  RequestStatus,
  RequestWithRelations,
  RevenueSummary,
  Role,
  SortDirection,
} from '../types';
import { createStore, type MockStore } from './dataset';
import { arabicIncludes } from '@/lib/search';
import { PRIORITIES, REQUEST_STATUSES } from '../types';
import { evaluateRoleChange } from '@/lib/auth/roles-admin';

/**
 * In-memory implementation of the repository.
 *
 * It exists so the whole product can be built, demoed and reviewed without a
 * database behind it, and so the tests and screenshots have fixed data. It is
 * deliberately boring: filter, sort, slice.
 * The store lives on `globalThis` so it survives dev hot reloads.
 */

const globalForStore = globalThis as unknown as { __sijilMockStore?: MockStore };

function store(): MockStore {
  if (!globalForStore.__sijilMockStore) {
    globalForStore.__sijilMockStore = createStore();
  }
  return globalForStore.__sijilMockStore;
}

function paginate<T>(rows: T[], page: number, pageSize: number): Paginated<T> {
  const total = rows.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const safePage = Math.min(Math.max(1, page), pageCount);
  const start = (safePage - 1) * pageSize;
  return {
    rows: rows.slice(start, start + pageSize),
    total,
    page: safePage,
    pageSize,
    pageCount,
  };
}

function compare<T>(a: T, b: T, field: keyof T, dir: SortDirection) {
  const left = a[field] as string | number | null | undefined;
  const right = b[field] as string | number | null | undefined;
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  const result = left < right ? -1 : 1;
  return dir === 'asc' ? result : -result;
}

function diff(before: Record<string, unknown> | null, after: Record<string, unknown> | null) {
  if (!before || !after) return [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  return [...keys].filter((key) => JSON.stringify(before[key]) !== JSON.stringify(after[key]));
}

function toJson(row: object) {
  return JSON.parse(JSON.stringify(row)) as Record<string, unknown>;
}

function withActor(entry: AuditEntry, profiles: Profile[]): AuditEntryWithActor {
  const actor = profiles.find((p) => p.id === entry.actor_id);
  return { ...entry, actor_name: actor ? actor.full_name : null };
}

function isRole(value: unknown): value is Role {
  return value === 'manager' || value === 'employee' || value === 'viewer';
}

/**
 * Which demo account is signed in.
 *
 * Order: the demo sign-in cookie, then SIJIL_DEMO_ROLE (handy for scripts and
 * tests), then the first profile. The cookie is the real path in the browser:
 * the sign-in screen writes it and every server render reads it, so the whole
 * app agrees on one user per request. Supabase Auth replaces this function.
 *
 * `next/headers` is imported lazily so the mock can also run outside a request
 * scope (unit tests, the seed script) without throwing.
 */
async function currentProfile(s: MockStore): Promise<Profile> {
  let cookieId: string | undefined;
  try {
    const { cookies } = await import('next/headers');
    // The demo sign-in stores the account id, not the role: a role can change
    // while the session is open, and the session should follow the person.
    cookieId = (await cookies()).get('SIJIL_DEMO_PROFILE')?.value;
  } catch {
    cookieId = undefined;
  }

  if (cookieId) {
    const signedIn = s.profiles.find((p) => p.id === cookieId);
    if (signedIn) return signedIn;
  }

  // Scripts and tests can pin a role without a browser.
  const envRole = process.env.SIJIL_DEMO_ROLE;
  if (isRole(envRole)) {
    const found = s.profiles.find((p) => p.role === envRole);
    if (found) return found;
  }

  return s.profiles[0] as Profile;
}

function decorate(s: MockStore, record: RequestRecord): RequestWithRelations {
  const client = s.clients.find((c) => c.id === record.client_id);
  const assignee = s.profiles.find((p) => p.id === record.assignee_id);
  return {
    ...record,
    client: client ? { id: client.id, name: client.name } : null,
    assignee: assignee ? { id: assignee.id, full_name: assignee.full_name } : null,
  };
}

function appendAudit(
  s: MockStore,
  table: AuditTable,
  action: AuditEntry['action'],
  recordId: string,
  actor: Profile,
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
) {
  const entry: AuditEntry = {
    id: s.nextAuditId++,
    table_name: table,
    record_id: recordId,
    action,
    actor_id: actor.id,
    actor_email: actor.email,
    changed_at: new Date().toISOString(),
    before,
    after,
    changed_fields: action === 'update' ? diff(before, after) : [],
  };
  s.audit.unshift(entry);
}

export const mockRepository: SijilRepository = {
  async getCurrentUser() {
    return currentProfile(store());
  },

  async listProfiles() {
    return [...store().profiles];
  },

  async updateProfileRole(id: string, role: Role): Promise<Profile> {
    const s = store();
    const actor = await currentProfile(s);
    const target = s.profiles.find((p) => p.id === id);

    const decision = evaluateRoleChange({ actor, target, nextRole: role, profiles: s.profiles });
    if (!decision.allowed) throw new Error(`ROLE_CHANGE_${decision.reason}`);

    const index = s.profiles.findIndex((p) => p.id === id);
    const updated: Profile = {
      ...(target as Profile),
      role,
      role_changed_at: new Date().toISOString(),
    };
    s.profiles[index] = updated;
    return updated;
  },

  async listClients(query: ClientQuery): Promise<Paginated<Client>> {
    const s = store();
    const search = query.search ?? '';
    const rows = s.clients
      .filter((client) => {
        if (query.status && query.status.length > 0 && !query.status.includes(client.status)) {
          return false;
        }
        if (search && !arabicIncludes(client.name, search) && !arabicIncludes(client.city, search)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
    return paginate(rows, query.page, query.pageSize);
  },

  async getClient(id: string) {
    return store().clients.find((client) => client.id === id) ?? null;
  },

  async createClient(input: ClientInput) {
    const s = store();
    const actor = await currentProfile(s);
    const now = new Date().toISOString();
    const client: Client = {
      id: crypto.randomUUID(),
      ...input,
      created_by: actor.id,
      created_at: now,
      updated_at: now,
    };
    s.clients.unshift(client);
    appendAudit(s, 'clients', 'insert', client.id, actor, null, toJson(client));
    return client;
  },

  async updateClient(id: string, input: ClientInput) {
    const s = store();
    const actor = await currentProfile(s);
    const existing = s.clients.find((client) => client.id === id);
    if (!existing) throw new Error('CLIENT_NOT_FOUND');
    const before = toJson(existing);
    Object.assign(existing, input, { updated_at: new Date().toISOString() });
    appendAudit(s, 'clients', 'update', id, actor, before, toJson(existing));
    return existing;
  },

  async deleteClient(id: string) {
    const s = store();
    const actor = await currentProfile(s);
    const existing = s.clients.find((client) => client.id === id);
    if (!existing) throw new Error('CLIENT_NOT_FOUND');
    s.clients = s.clients.filter((client) => client.id !== id);
    appendAudit(s, 'clients', 'delete', id, actor, toJson(existing), null);
  },

  async listRequests(query: RequestQuery): Promise<Paginated<RequestWithRelations>> {
    const s = store();
    const search = query.search ?? '';
    const sortField = query.sort?.field ?? 'created_at';
    const sortDir = query.sort?.direction ?? 'desc';

    const rows = s.requests.filter((record) => {
      if (query.status && query.status.length > 0 && !query.status.includes(record.status)) {
        return false;
      }
      if (query.priority && query.priority.length > 0 && !query.priority.includes(record.priority)) {
        return false;
      }
      if (query.clientId && record.client_id !== query.clientId) return false;
      if (query.assigneeId && record.assignee_id !== query.assigneeId) return false;
      if (search) {
        const client = s.clients.find((c) => c.id === record.client_id);
        if (!arabicIncludes(record.title, search) && !arabicIncludes(client?.name, search)) return false;
      }
      return true;
    });

    rows.sort((a, b) => compare(a, b, sortField, sortDir) || (a.id < b.id ? -1 : 1));

    const page = paginate(rows, query.page, query.pageSize);
    return { ...page, rows: page.rows.map((record) => decorate(s, record)) };
  },

  async getRequest(id: string) {
    const s = store();
    const record = s.requests.find((row) => row.id === id);
    return record ? decorate(s, record) : null;
  },

  async createRequest(input: RequestInput) {
    const s = store();
    const actor = await currentProfile(s);
    const now = new Date().toISOString();
    const record: RequestRecord = {
      id: crypto.randomUUID(),
      ...input,
      created_by: actor.id,
      created_at: now,
      updated_at: now,
      // The database stamps this (stamp_closed_at); the mock does the same so
      // both sources agree on what "closed" means and when it happened.
      closed_at: input.status === 'done' ? now : null,
    };
    s.requests.unshift(record);
    appendAudit(s, 'requests', 'insert', record.id, actor, null, toJson(record));
    return record;
  },

  async updateRequest(id: string, input: RequestInput) {
    const s = store();
    const actor = await currentProfile(s);
    const existing = s.requests.find((row) => row.id === id);
    if (!existing) throw new Error('REQUEST_NOT_FOUND');
    const before = toJson(existing);
    const now = new Date().toISOString();
    // Same three rules as the trigger: becoming Done stamps the moment, leaving
    // Done clears it, and an edit that keeps the status keeps the date.
    const closedAt =
      input.status === 'done' ? (existing.status === 'done' ? existing.closed_at : now) : null;
    Object.assign(existing, input, { updated_at: now, closed_at: closedAt });
    appendAudit(s, 'requests', 'update', id, actor, before, toJson(existing));
    return existing;
  },

  async deleteRequest(id: string) {
    const s = store();
    const actor = await currentProfile(s);
    const existing = s.requests.find((row) => row.id === id);
    if (!existing) throw new Error('REQUEST_NOT_FOUND');
    s.requests = s.requests.filter((row) => row.id !== id);
    appendAudit(s, 'requests', 'delete', id, actor, toJson(existing), null);
  },

  async listComments(requestId: string) {
    const s = store();
    return s.comments
      .filter((comment) => comment.request_id === requestId)
      .sort((a, b) => (a.created_at < b.created_at ? -1 : 1));
  },

  async addComment(requestId: string, body: string) {
    const s = store();
    const actor = await currentProfile(s);
    const comment = {
      id: crypto.randomUUID(),
      request_id: requestId,
      author_id: actor.id,
      author_name: actor.full_name,
      body,
      created_at: new Date().toISOString(),
    };
    s.comments.push(comment);
    return comment;
  },

  async listAudit(query: AuditQuery): Promise<Paginated<AuditEntryWithActor>> {
    const s = store();
    const rows = s.audit.filter((entry) => {
      if (query.table && entry.table_name !== query.table) return false;
      if (query.action && entry.action !== query.action) return false;
      if (query.recordId && entry.record_id !== query.recordId) return false;
      return true;
    });
    const page = paginate(rows, query.page, query.pageSize);
    return { ...page, rows: page.rows.map((entry) => withActor(entry, s.profiles)) };
  },

  async listAuditForRecord(table: AuditTable, recordId: string, limit: number) {
    const s = store();
    return s.audit
      .filter((entry) => entry.table_name === table && entry.record_id === recordId)
      .slice(0, limit)
      .map((entry) => withActor(entry, s.profiles));
  },

  async getRequestsByDay(days: number) {
    const s = store();
    const buckets = new Map<string, number>();
    for (let i = days - 1; i >= 0; i -= 1) {
      const day = new Date();
      day.setHours(0, 0, 0, 0);
      day.setDate(day.getDate() - i);
      buckets.set(day.toISOString().slice(0, 10), 0);
    }
    for (const record of s.requests) {
      const key = record.created_at.slice(0, 10);
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    return [...buckets.entries()].map(([date, count]) => ({ date, count }));
  },

  async getRevenue(months: number): Promise<RevenueSummary> {
    const s = store();
    return summariseRevenue(s.requests, months);
  },

  async getTopClients(limit: number) {
    const s = store();
    const totals = new Map<string, { total: number; count: number }>();
    for (const record of s.requests) {
      const current = totals.get(record.client_id) ?? { total: 0, count: 0 };
      totals.set(record.client_id, {
        total: current.total + (record.amount ?? 0),
        count: current.count + 1,
      });
    }
    return [...totals.entries()]
      .map(([id, value]) => ({
        id,
        name: s.clients.find((client) => client.id === id)?.name ?? id,
        total: value.total,
        count: value.count,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, limit);
  },

  async getStats(): Promise<DashboardStats> {
    const s = store();
    const today = new Date().toISOString().slice(0, 10);
    const me = await currentProfile(s);
    const openStatuses: RequestStatus[] = ['new', 'in_progress', 'waiting'];

    const byStatus = Object.fromEntries(
      REQUEST_STATUSES.map((status) => [status, 0]),
    ) as Record<RequestStatus, number>;
    const byPriority = Object.fromEntries(PRIORITIES.map((priority) => [priority, 0])) as Record<
      Priority,
      number
    >;

    let openRequests = 0;
    let overdueRequests = 0;
    let closedRequests = 0;
    let totalAmount = 0;
    let mineTotal = 0;
    let mineOpen = 0;
    let mineOverdue = 0;

    for (const row of s.requests) {
      byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
      byPriority[row.priority] = (byPriority[row.priority] ?? 0) + 1;
      totalAmount += row.amount ?? 0;

      const isOpen = openStatuses.includes(row.status);
      const isOverdue = isOpen && row.due_date !== null && row.due_date < today;

      if (isOpen) openRequests += 1;
      if (isOverdue) overdueRequests += 1;
      if (row.status === 'done') closedRequests += 1;

      if (row.assignee_id === me.id) {
        mineTotal += 1;
        if (isOpen) mineOpen += 1;
        if (isOverdue) mineOverdue += 1;
      }
    }

    return {
      totalRequests: s.requests.length,
      openRequests,
      overdueRequests,
      closedRequests,
      totalClients: s.clients.length,
      totalAmount,
      byStatus,
      byPriority,
      assignedToMe: { total: mineTotal, open: mineOpen, overdue: mineOverdue },
    };
  },
};
