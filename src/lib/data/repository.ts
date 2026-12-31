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
  RequestWithRelations,
  RevenueSummary,
  Role,
} from './types';

/**
 * The single seam between the UI and the database.
 *
 * Every screen and server action talks to this interface only. Two
 * implementations exist:
 *   - mock/     in-memory data, used when SIJIL_DATA_SOURCE=mock
 *   - supabase/ the real one, selected by SIJIL_DATA_SOURCE=supabase
 *
 * Nothing above this line imports a database client, so swapping the
 * implementation touches no component.
 */
export interface SijilRepository {
  /** The signed-in user. Drives the role checks in the UI. */
  getCurrentUser(): Promise<Profile>;

  listProfiles(): Promise<Profile[]>;

  /**
   * Change someone's role. Manager-only, and refused when it would leave the
   * system without a manager. `role_changed_at` is stamped by the database.
   */
  updateProfileRole(id: string, role: Role): Promise<Profile>;

  listClients(query: ClientQuery): Promise<Paginated<Client>>;
  getClient(id: string): Promise<Client | null>;
  createClient(input: ClientInput): Promise<Client>;
  updateClient(id: string, input: ClientInput): Promise<Client>;
  deleteClient(id: string): Promise<void>;

  listRequests(query: RequestQuery): Promise<Paginated<RequestWithRelations>>;
  getRequest(id: string): Promise<RequestWithRelations | null>;
  createRequest(input: RequestInput): Promise<RequestRecord>;
  updateRequest(id: string, input: RequestInput): Promise<RequestRecord>;
  deleteRequest(id: string): Promise<void>;

  /** Comments on one request, oldest first. Append-only: no update, no delete. */
  listComments(requestId: string): Promise<Comment[]>;
  addComment(requestId: string, body: string): Promise<Comment>;

  listAudit(query: AuditQuery): Promise<Paginated<AuditEntryWithActor>>;
  listAuditForRecord(
    table: AuditTable,
    recordId: string,
    limit: number,
  ): Promise<AuditEntryWithActor[]>;

  getStats(): Promise<DashboardStats>;

  /** Requests created per day for the last `days` days, oldest first. */
  getRequestsByDay(days: number): Promise<{ date: string; count: number }[]>;

  /**
   * Money on the books: realised revenue, open pipeline, the average request
   * value, and realised revenue per month for the last `months` months.
   */
  getRevenue(months: number): Promise<RevenueSummary>;

  /** The clients worth the most, by total request value. */
  getTopClients(limit: number): Promise<{ id: string; name: string; total: number; count: number }[]>;
}
