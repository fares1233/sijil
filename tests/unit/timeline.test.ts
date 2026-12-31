import { describe, expect, it } from 'vitest';
import { buildTimeline } from '@/lib/timeline';
import type { AuditEntryWithActor, Comment } from '@/lib/data/types';

const comments: Comment[] = [
  {
    id: 'c1',
    request_id: 'r1',
    author_id: 'p1',
    author_name: 'مريم عبد الرحمن',
    body: 'اتفقنا على مرحلتين',
    created_at: '2026-12-20T10:00:00.000Z',
  },
];

const audit: AuditEntryWithActor[] = [
  {
    id: 1,
    table_name: 'requests',
    record_id: 'r1',
    action: 'update',
    actor_id: 'p2',
    actor_email: 'manager@sijil.app',
    changed_at: '2026-12-21T09:00:00.000Z',
    before: { status: 'new' },
    after: { status: 'done' },
    changed_fields: ['status'],
    actor_name: 'فارس الشافعي',
  },
];

describe('buildTimeline', () => {
  it('gives the manager comments and audit entries, newest first', () => {
    const items = buildTimeline({ comments, audit, role: 'manager', fallbackAuthor: '—' });
    expect(items).toHaveLength(2);
    expect(items[0]!.kind).toBe('audit');
    expect(items[1]!.kind).toBe('comment');
  });

  it('gives the employee comments only', () => {
    const items = buildTimeline({ comments, audit, role: 'employee', fallbackAuthor: '—' });
    expect(items).toHaveLength(1);
    expect(items[0]!.kind).toBe('comment');
  });

  it('gives the viewer comments only', () => {
    const items = buildTimeline({ comments, audit, role: 'viewer', fallbackAuthor: '—' });
    expect(items).toHaveLength(1);
    expect(items[0]!.kind).toBe('comment');
  });

  it('falls back to the given name when an author is missing', () => {
    const orphan: Comment[] = [{ ...comments[0]!, author_name: null }];
    const items = buildTimeline({ comments: orphan, audit: [], role: 'viewer', fallbackAuthor: '—' });
    expect(items[0]!.author).toBe('—');
  });
});
