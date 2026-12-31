import { OPEN_STATUSES, type RequestStatus, type RevenueSummary } from '@/lib/data/types';

/**
 * The money figures on the dashboard, computed once and shared by both data
 * sources.
 *
 * Both adapters hand the same three columns (`status`, `amount`, `closed_at`)
 * to `summariseRevenue`, so the mock and Supabase can never drift apart in how
 * they add up. There is no cost data anywhere in the system, so every figure
 * here is revenue, not profit.
 */

export type RevenueRow = {
  status: RequestStatus;
  amount: number | null;
  /**
   * The month a done request was closed in, stamped by the database when the
   * status became Done. Null on open rows, and on a done row the backfill has
   * not reached yet: the money is still earned, it just has no month.
   */
  closed_at: string | null;
};

/** `2026-12`, the key a month bucket is filed under. */
export function monthKey(value: Date | string): string {
  const date = typeof value === 'string' ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

/** The last `months` month keys, oldest first, ending with the current month. */
export function lastMonths(months: number, now = new Date()): string[] {
  const keys: string[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    keys.push(monthKey(new Date(now.getFullYear(), now.getMonth() - i, 1)));
  }
  return keys;
}

export function summariseRevenue(
  rows: RevenueRow[],
  months: number,
  now = new Date(),
): RevenueSummary {
  const buckets = new Map<string, number>(lastMonths(months, now).map((key) => [key, 0]));

  let realised = 0;
  let pipeline = 0;
  let amountTotal = 0;
  let withAmount = 0;

  for (const row of rows) {
    const amount = row.amount === null || row.amount === undefined ? 0 : Number(row.amount);

    if (row.amount !== null && row.amount !== undefined) {
      amountTotal += amount;
      withAmount += 1;
    }

    if (row.status === 'done') {
      // Earned whether or not it carries a closing date; only the month needs one.
      realised += amount;
      if (row.closed_at) {
        const key = monthKey(row.closed_at);
        if (buckets.has(key)) buckets.set(key, (buckets.get(key) ?? 0) + amount);
      }
    } else if (OPEN_STATUSES.includes(row.status)) {
      pipeline += amount;
    }
  }

  return {
    realised,
    pipeline,
    average: withAmount === 0 ? 0 : Math.round(amountTotal / withAmount),
    byMonth: [...buckets.entries()].map(([month, total]) => ({ month, total })),
  };
}
