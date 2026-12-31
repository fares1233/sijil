import type { RequestStatus } from '@/lib/data/types';

/** A request is overdue when it has a due date in the past and is still open. */
export function isOverdue(
  dueDate: string | null,
  status: RequestStatus,
  today = new Date().toISOString().slice(0, 10),
) {
  if (!dueDate) return false;
  if (status === 'done' || status === 'canceled') return false;
  return dueDate < today;
}
