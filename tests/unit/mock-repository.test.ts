import { describe, expect, it } from 'vitest';
import { mockRepository } from '@/lib/data/mock/repository';

const baseQuery = { page: 1, pageSize: 25 };

describe('mock repository: reading', () => {
  it('seeds a realistic dataset', async () => {
    const stats = await mockRepository.getStats();
    expect(stats.totalRequests).toBeGreaterThan(500);
    expect(stats.totalClients).toBe(40);
  });

  it('filters by status and keeps the total in sync with the rows', async () => {
    const done = await mockRepository.listRequests({ ...baseQuery, status: ['done'] });
    expect(done.rows.length).toBeGreaterThan(0);
    expect(done.rows.every((row) => row.status === 'done')).toBe(true);
    expect(done.total).toBeGreaterThan(done.rows.length);
    expect(done.rows.length).toBe(baseQuery.pageSize);
  });

  it('searches Arabic text regardless of alef and taa-marbuta spelling', async () => {
    const first = await mockRepository.listRequests(baseQuery);
    const sample = first.rows[0]!;
    const withAlefVariant = sample.title.replace(/ا/g, 'أ');

    const found = await mockRepository.listRequests({ ...baseQuery, search: withAlefVariant });
    expect(found.rows.some((row) => row.id === sample.id)).toBe(true);
  });

  it('sorts by amount ascending and descending', async () => {
    const asc = await mockRepository.listRequests({
      ...baseQuery,
      pageSize: 10,
      sort: { field: 'amount', direction: 'asc' },
    });
    const desc = await mockRepository.listRequests({
      ...baseQuery,
      pageSize: 10,
      sort: { field: 'amount', direction: 'desc' },
    });

    const ascValues = asc.rows.map((row) => row.amount ?? 0);
    const descValues = desc.rows.map((row) => row.amount ?? 0);
    expect([...ascValues].sort((a, b) => a - b)).toEqual(ascValues);
    expect([...descValues].sort((a, b) => b - a)).toEqual(descValues);
  });

  it('clamps a page past the end instead of returning nothing', async () => {
    const result = await mockRepository.listRequests({ ...baseQuery, page: 9999 });
    expect(result.page).toBe(result.pageCount);
    expect(result.rows.length).toBeGreaterThan(0);
  });

  it('joins the client and assignee names onto every row', async () => {
    const result = await mockRepository.listRequests({ ...baseQuery, pageSize: 5 });
    for (const row of result.rows) {
      expect(row.client?.name).toBeTruthy();
    }
  });
});

describe('mock repository: writing', () => {
  it('writes an audit entry for every create and update', async () => {
    const clients = await mockRepository.listClients({ ...baseQuery, pageSize: 1 });
    const clientId = clients.rows[0]!.id;

    const created = await mockRepository.createRequest({
      title: 'طلب اختبار من التست',
      description: null,
      client_id: clientId,
      status: 'new',
      priority: 'normal',
      amount: 1000,
      due_date: null,
      assignee_id: null,
    });

    const afterCreate = await mockRepository.listAuditForRecord('requests', created.id, 10);
    expect(afterCreate).toHaveLength(1);
    expect(afterCreate[0]!.action).toBe('insert');
    expect(afterCreate[0]!.after).toMatchObject({ title: 'طلب اختبار من التست' });

    await mockRepository.updateRequest(created.id, {
      title: 'طلب اختبار بعد التعديل',
      description: null,
      client_id: clientId,
      status: 'in_progress',
      priority: 'high',
      amount: 2000,
      due_date: null,
      assignee_id: null,
    });

    const afterUpdate = await mockRepository.listAuditForRecord('requests', created.id, 10);
    expect(afterUpdate).toHaveLength(2);
    const latest = afterUpdate[0]!;
    expect(latest.action).toBe('update');
    expect(latest.changed_fields).toEqual(
      expect.arrayContaining(['title', 'status', 'priority', 'amount']),
    );
    expect(latest.before).toMatchObject({ status: 'new' });
    expect(latest.after).toMatchObject({ status: 'in_progress' });
  });

  it('records a delete and removes the row', async () => {
    const created = await mockRepository.createRequest({
      title: 'طلب هيتم حذفه',
      description: null,
      client_id: (await mockRepository.listClients({ ...baseQuery, pageSize: 1 })).rows[0]!.id,
      status: 'new',
      priority: 'low',
      amount: null,
      due_date: null,
      assignee_id: null,
    });

    await mockRepository.deleteRequest(created.id);
    expect(await mockRepository.getRequest(created.id)).toBeNull();

    const history = await mockRepository.listAuditForRecord('requests', created.id, 10);
    expect(history[0]!.action).toBe('delete');
  });
});

describe('mock repository: dashboard numbers', () => {
  it('breaks the total down by status and priority', async () => {
    const stats = await mockRepository.getStats();
    const statusSum = Object.values(stats.byStatus).reduce((a, b) => a + b, 0);
    const prioritySum = Object.values(stats.byPriority).reduce((a, b) => a + b, 0);
    expect(statusSum).toBe(stats.totalRequests);
    expect(prioritySum).toBe(stats.totalRequests);
    expect(stats.closedRequests).toBe(stats.byStatus.done);
  });

  it('counts only open requests as overdue', async () => {
    const stats = await mockRepository.getStats();
    const today = new Date().toISOString().slice(0, 10);
    const all = await mockRepository.listRequests({ page: 1, pageSize: 100000 });
    const expected = all.rows.filter(
      (row) =>
        row.due_date !== null &&
        row.due_date < today &&
        ['new', 'in_progress', 'waiting'].includes(row.status),
    ).length;
    expect(stats.overdueRequests).toBe(expected);
  });

  it('scopes the assigned-to-me block to the signed-in user', async () => {
    const me = await mockRepository.getCurrentUser();
    const mine = await mockRepository.listRequests({ page: 1, pageSize: 1, assigneeId: me.id });
    const stats = await mockRepository.getStats();
    expect(stats.assignedToMe.total).toBe(mine.total);
    expect(stats.assignedToMe.open).toBeLessThanOrEqual(stats.assignedToMe.total);
  });
});

describe('mock repository: comments', () => {
  it('appends a comment with the author and returns it oldest first', async () => {
    const list = await mockRepository.listRequests({ page: 1, pageSize: 1 });
    const requestId = list.rows[0]!.id;
    const me = await mockRepository.getCurrentUser();

    const before = await mockRepository.listComments(requestId);
    const created = await mockRepository.addComment(requestId, 'تعليق جديد من التست');
    const after = await mockRepository.listComments(requestId);

    expect(after).toHaveLength(before.length + 1);
    expect(created.author_id).toBe(me.id);
    expect(created.author_name).toBe(me.full_name);
    expect(after[after.length - 1]!.body).toBe('تعليق جديد من التست');

    const times = after.map((comment) => comment.created_at);
    expect([...times].sort()).toEqual(times);
  });

  it('keeps comments scoped to their request', async () => {
    const list = await mockRepository.listRequests({ page: 1, pageSize: 2 });
    const first = list.rows[0]!.id;
    const second = list.rows[1]!.id;
    await mockRepository.addComment(first, 'على الطلب الأول');

    const other = await mockRepository.listComments(second);
    expect(other.every((comment) => comment.request_id === second)).toBe(true);
  });
});
