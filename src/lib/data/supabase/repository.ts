import type { SijilRepository } from '../repository';
import { PRIORITIES, REQUEST_STATUSES } from '../types';
import { normalizeArabic } from '@/lib/search';
import { summariseRevenue } from '@/lib/revenue';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import type {
  AuditEntryWithActor,
  AuditQuery,
  AuditTable,
  Client,
  Comment,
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
} from '../types';

/**
 * Supabase implementation of the same interface.
 *
 * This is the file that becomes live when SIJIL_DATA_SOURCE=supabase and the
 * two NEXT_PUBLIC_* keys are set. Nothing else changes: every screen already
 * reads through `getRepository()`.
 *
 * Conventions taken from the current Supabase Next.js SSR guide:
 *   - a server client per request, built from `cookies()` with getAll/setAll
 *   - `getClaims()` for identity, never `getSession()`
 *   - the audit log is written by a database trigger inside the same
 *     transaction as the change, so this file never inserts audit rows itself
 */

// `requests` has two foreign keys into `profiles` (assignee_id, created_by), so
// the embed has to name the one it means or PostgREST refuses the query.
const REQUEST_SELECT =
  '*, client:clients(id, name), assignee:profiles!requests_assignee_id_fkey(id, full_name)';

/** Strips characters that would break a PostgREST `or` expression. */
function safeTerm(term: string) {
  return term.replace(/[,()*%]/g, ' ').trim();
}

function emptyPage<T>(page: number, pageSize: number): Paginated<T> {
  return { rows: [], total: 0, page, pageSize, pageCount: 1 };
}

export const supabaseRepository: SijilRepository = {
  async getCurrentUser(): Promise<Profile> {
    const supabase = await createSupabaseServerClient();
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError) throw claimsError;

    const userId = claims?.claims?.sub;
    if (!userId) throw new Error('NOT_AUTHENTICATED');

    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, role, locale, created_at, role_changed_at')
      .eq('id', userId)
      .single();
    if (error) throw error;

    return {
      ...(data as Omit<Profile, 'email'>),
      email: String(claims?.claims?.email ?? ''),
    };
  },

  async listProfiles(): Promise<Profile[]> {
    const supabase = await createSupabaseServerClient();
    // `email` is denormalised onto profiles in schema.sql; the Users screen
    // shows it, and the browser client cannot read auth.users.
    const { data, error } = await supabase
      .from('profiles')
      .select('id, full_name, email, role, locale, created_at, role_changed_at')
      .order('full_name');
    if (error) throw error;
    return (data ?? []) as unknown as Profile[];
  },

  async updateProfileRole(id: string, role: Role): Promise<Profile> {
    const supabase = await createSupabaseServerClient();
    // `role_changed_at` is stamped by the guard trigger, not sent from here.
    const { data, error } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select('id, full_name, role, locale, created_at, role_changed_at')
      .single();
    if (error) throw error;
    return { ...(data as Omit<Profile, 'email'>), email: '' };
  },

  async listClients(query: ClientQuery): Promise<Paginated<Client>> {
    const supabase = await createSupabaseServerClient();
    const from = (query.page - 1) * query.pageSize;

    let builder = supabase
      .from('clients')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, from + query.pageSize - 1);

    if (query.status && query.status.length > 0) {
      builder = builder.in('status', query.status);
    }
    const term = query.search ? safeTerm(query.search) : '';
    if (term) {
      builder = builder.ilike('search_key', `%${normalizeArabic(term)}%`);
    }

    const { data, error, count } = await builder;
    if (error) throw error;

    const total = count ?? 0;
    return {
      rows: (data ?? []) as Client[],
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async getClient(id: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('clients').select('*').eq('id', id).maybeSingle();
    if (error) throw error;
    return (data as Client | null) ?? null;
  },

  async createClient(input: ClientInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('clients').insert(input).select('*').single();
    if (error) throw error;
    return data as Client;
  },

  async updateClient(id: string, input: ClientInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('clients')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data as Client;
  },

  async deleteClient(id: string) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) throw error;
  },

  async listRequests(query: RequestQuery): Promise<Paginated<RequestWithRelations>> {
    const supabase = await createSupabaseServerClient();
    const from = (query.page - 1) * query.pageSize;

    let builder = supabase
      .from('requests')
      .select(REQUEST_SELECT, { count: 'exact' })
      .order(query.sort?.field ?? 'created_at', {
        ascending: query.sort?.direction === 'asc',
      })
      .range(from, from + query.pageSize - 1);

    if (query.status && query.status.length > 0) builder = builder.in('status', query.status);
    if (query.priority && query.priority.length > 0) builder = builder.in('priority', query.priority);
    if (query.clientId) builder = builder.eq('client_id', query.clientId);
    if (query.assigneeId) builder = builder.eq('assignee_id', query.assigneeId);

    const term = query.search ? safeTerm(query.search) : '';
    if (term) {
      // Client names live on the joined table, so resolve matching client ids first.
      const { data: matchingClients } = await supabase
        .from('clients')
        .select('id')
        .ilike('search_key', `%${normalizeArabic(term)}%`)
        .limit(200);

      const ids = (matchingClients ?? []).map((row) => row.id as string);
      builder = ids.length
        ? builder.or(`search_key.ilike.%${normalizeArabic(term)}%,client_id.in.(${ids.join(',')})`)
        : builder.ilike('search_key', `%${normalizeArabic(term)}%`);
    }

    const { data, error, count } = await builder;
    if (error) throw error;

    const total = count ?? 0;
    return {
      rows: (data ?? []) as unknown as RequestWithRelations[],
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async getRequest(id: string) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('requests')
      .select(REQUEST_SELECT)
      .eq('id', id)
      .maybeSingle();
    if (error) throw error;
    return (data as unknown as RequestWithRelations | null) ?? null;
  },

  async createRequest(input: RequestInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.from('requests').insert(input).select('*').single();
    if (error) throw error;
    return data as RequestRecord;
  },

  async updateRequest(id: string, input: RequestInput) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('requests')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) throw error;
    return data as RequestRecord;
  },

  async deleteRequest(id: string) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.from('requests').delete().eq('id', id);
    if (error) throw error;
  },

  async listComments(requestId: string): Promise<Comment[]> {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('comments')
      .select('id, request_id, author_id, body, created_at, author:profiles(full_name)')
      .eq('request_id', requestId)
      .order('created_at', { ascending: true });
    if (error) throw error;

    return ((data ?? []) as unknown as Array<Omit<Comment, "author_name"> & { author: { full_name: string } | null }>).map(
      (row) => ({
        id: row.id,
        request_id: row.request_id,
        author_id: row.author_id,
        author_name: row.author?.full_name ?? null,
        body: row.body,
        created_at: row.created_at,
      }),
    );
  },

  async addComment(requestId: string, body: string): Promise<Comment> {
    const supabase = await createSupabaseServerClient();
    const { data: claims, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError) throw claimsError;

    const { data, error } = await supabase
      .from('comments')
      .insert({
        request_id: requestId,
        author_id: claims?.claims?.sub ?? null,
        body,
      })
      .select('id, request_id, author_id, body, created_at')
      .single();
    if (error) throw error;

    return { ...(data as Omit<Comment, 'author_name'>), author_name: null };
  },

  async listAudit(query: AuditQuery): Promise<Paginated<AuditEntryWithActor>> {
    const supabase = await createSupabaseServerClient();
    const from = (query.page - 1) * query.pageSize;

    let builder = supabase
      .from('audit_log')
      .select('*', { count: 'exact' })
      .order('changed_at', { ascending: false })
      .range(from, from + query.pageSize - 1);

    if (query.table) builder = builder.eq('table_name', query.table);
    if (query.action) builder = builder.eq('action', query.action);
    if (query.recordId) builder = builder.eq('record_id', query.recordId);

    const { data, error, count } = await builder;
    if (error) throw error;

    const total = count ?? 0;
    const rows = (data ?? []) as AuditEntryWithActor[];
    return {
      rows: await attachActorNames(rows),
      total,
      page: query.page,
      pageSize: query.pageSize,
      pageCount: Math.max(1, Math.ceil(total / query.pageSize)),
    };
  },

  async listAuditForRecord(table: AuditTable, recordId: string, limit: number) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase
      .from('audit_log')
      .select('*')
      .eq('table_name', table)
      .eq('record_id', recordId)
      .order('changed_at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return attachActorNames((data ?? []) as AuditEntryWithActor[]);
  },

  /**
   * Dashboard numbers.
   *
   * One narrow select, aggregation in JS: five columns over the table is cheap at
   * this size and keeps the numbers identical to the mock implementation. At tens
   * of thousands of rows this becomes an RPC returning counts from Postgres.
   */
  async getRequestsByDay(days: number): Promise<{ date: string; count: number }[]> {
    const supabase = await createSupabaseServerClient();
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));

    const { data, error } = await supabase
      .from('requests')
      .select('created_at')
      .gte('created_at', since.toISOString());
    if (error) throw error;

    const buckets = new Map<string, number>();
    for (let i = 0; i < days; i += 1) {
      const day = new Date(since);
      day.setDate(since.getDate() + i);
      buckets.set(day.toISOString().slice(0, 10), 0);
    }
    for (const row of data ?? []) {
      const key = String((row as { created_at: string }).created_at).slice(0, 10);
      if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + 1);
    }
    return [...buckets.entries()].map(([date, count]) => ({ date, count }));
  },

  async getRevenue(months: number): Promise<RevenueSummary> {
    const supabase = await createSupabaseServerClient();
    // Three columns and one round trip; the adding up happens in the shared
    // summariser so this path and the mock one agree by construction.
    // `closed_at` is written by the database trigger, never by this adapter.
    const { data, error } = await supabase.from('requests').select('status, amount, closed_at');
    if (error) throw error;

    return summariseRevenue(
      (data ?? []) as { status: RequestStatus; amount: number | null; closed_at: string | null }[],
      months,
    );
  },

  async getTopClients(
    limit: number,
  ): Promise<{ id: string; name: string; total: number; count: number }[]> {
    const supabase = await createSupabaseServerClient();
    // Aggregated here rather than in SQL: at this size it is one round trip and
    // no extra schema. A `request_totals_by_client` view is the next step when
    // the table outgrows a single fetch.
    const { data, error } = await supabase
      .from('requests')
      .select('client_id, amount, client:clients(name)');
    if (error) throw error;

    const totals = new Map<string, { name: string; total: number; count: number }>();
    for (const row of (data ?? []) as unknown as {
      client_id: string;
      amount: number | null;
      client: { name: string } | null;
    }[]) {
      const current = totals.get(row.client_id) ?? {
        name: row.client?.name ?? row.client_id,
        total: 0,
        count: 0,
      };
      current.total += Number(row.amount ?? 0);
      current.count += 1;
      totals.set(row.client_id, current);
    }
    return [...totals.entries()]
      .map(([id, value]) => ({ id, name: value.name, total: value.total, count: value.count }))
      .sort((a, b) => b.total - a.total)
      .slice(0, limit);
  },

  async getStats(): Promise<DashboardStats> {
    const supabase = await createSupabaseServerClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims?.sub ?? null;
    const today = new Date().toISOString().slice(0, 10);

    const [rows, clients] = await Promise.all([
      supabase.from('requests').select('status, priority, due_date, assignee_id, amount'),
      supabase.from('clients').select('id', { count: 'exact', head: true }),
    ]);
    if (rows.error) throw rows.error;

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

    type Row = {
      status: RequestStatus;
      priority: Priority;
      due_date: string | null;
      assignee_id: string | null;
      amount: number | null;
    };

    for (const row of (rows.data ?? []) as Row[]) {
      byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
      byPriority[row.priority] = (byPriority[row.priority] ?? 0) + 1;
      totalAmount += row.amount ?? 0;

      const isOpen =
        row.status === 'new' || row.status === 'in_progress' || row.status === 'waiting';
      const isOverdue = isOpen && row.due_date !== null && row.due_date < today;

      if (isOpen) openRequests += 1;
      if (isOverdue) overdueRequests += 1;
      if (row.status === 'done') closedRequests += 1;

      if (userId && row.assignee_id === userId) {
        mineTotal += 1;
        if (isOpen) mineOpen += 1;
        if (isOverdue) mineOverdue += 1;
      }
    }

    return {
      totalRequests: ((rows.data ?? []) as Row[]).length,
      openRequests,
      overdueRequests,
      closedRequests,
      totalClients: clients.count ?? 0,
      totalAmount,
      byStatus,
      byPriority,
      assignedToMe: { total: mineTotal, open: mineOpen, overdue: mineOverdue },
    };
  },
};

/**
 * `audit_log` has no foreign key to `profiles` on purpose: an entry must survive
 * a deleted user. Names are resolved from actor_id when the profile still exists,
 * and fall back to the stored email otherwise.
 */
async function attachActorNames(rows: AuditEntryWithActor[]): Promise<AuditEntryWithActor[]> {
  if (rows.length === 0) return rows;

  const supabase = await createSupabaseServerClient();
  const ids = [...new Set(rows.map((row) => row.actor_id).filter(Boolean))] as string[];
  if (ids.length === 0) return rows;

  const { data } = await supabase.from('profiles').select('id, full_name').in('id', ids);
  const names = new Map<string, string>(
    ((data ?? []) as Array<{ id: string; full_name: string }>).map((p) => [p.id, p.full_name]),
  );

  return rows.map((row) => ({
    ...row,
    actor_name: row.actor_id ? names.get(row.actor_id) ?? null : null,
  }));
}
