import type { AuditEntryWithActor, Comment, Role } from '@/lib/data/types';
import { can } from '@/lib/auth/roles';

export type TimelineItem =
  | { kind: 'comment'; id: string; at: string; author: string; body: string }
  | { kind: 'audit'; id: number; at: string; author: string; action: string; fields: string[] };

/**
 * One merged timeline for a request, newest first.
 *
 * The role gate lives here, not only on the audit page: audit entries are
 * manager-only, so an employee or a viewer sees the comments and nothing else.
 * The database enforces the same rule with RLS; this is the UI half of it.
 */
export function buildTimeline({
  comments,
  audit,
  role,
  fallbackAuthor,
}: {
  comments: Comment[];
  audit: AuditEntryWithActor[];
  role: Role;
  fallbackAuthor: string;
}): TimelineItem[] {
  const items: TimelineItem[] = comments.map((comment) => ({
    kind: 'comment',
    id: comment.id,
    at: comment.created_at,
    author: comment.author_name ?? fallbackAuthor,
    body: comment.body,
  }));

  if (can(role, 'audit.read')) {
    for (const entry of audit) {
      items.push({
        kind: 'audit',
        id: entry.id,
        at: entry.changed_at,
        author: entry.actor_name ?? entry.actor_email ?? fallbackAuthor,
        action: entry.action,
        fields: entry.changed_fields,
      });
    }
  }

  return items.sort((a, b) => (a.at < b.at ? 1 : -1));
}
