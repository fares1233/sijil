import { describe, expect, it } from 'vitest';
import { lastMonths, monthKey, summariseRevenue, type RevenueRow } from '@/lib/revenue';
import { mockRepository } from '@/lib/data/mock/repository';

const NOW = new Date('2026-12-15T12:00:00Z');

function row(
  status: RevenueRow['status'],
  amount: number | null,
  closed: string | null,
): RevenueRow {
  return { status, amount, closed_at: closed };
}

describe('revenue summary', () => {
  it('counts done requests as realised and open ones as pipeline', () => {
    const summary = summariseRevenue(
      [
        row('done', 1000, '2026-12-02T10:00:00Z'),
        row('done', 500, '2026-11-20T10:00:00Z'),
        row('new', 2000, null),
        row('in_progress', 3000, null),
        row('waiting', 4000, null),
        row('canceled', 9000, null),
      ],
      12,
      NOW,
    );

    expect(summary.realised).toBe(1500);
    // Canceled work is neither earned nor in play.
    expect(summary.pipeline).toBe(9000);
    // The average is over every request that carries an amount, cancelled ones included.
    expect(summary.average).toBe(Math.round((1000 + 500 + 2000 + 3000 + 4000 + 9000) / 6));
  });

  it('leaves requests without an amount out of the average but keeps them in the count of rows', () => {
    const summary = summariseRevenue(
      [row('done', null, '2026-12-02T10:00:00Z'), row('done', 800, '2026-12-03T10:00:00Z')],
      12,
      NOW,
    );
    expect(summary.realised).toBe(800);
    expect(summary.average).toBe(800);
  });

  it('returns one bucket per month, oldest first, ending with the current month', () => {
    const summary = summariseRevenue([], 12, NOW);
    expect(summary.byMonth).toHaveLength(12);
    expect(summary.byMonth[0]!.month).toBe('2026-01');
    expect(summary.byMonth[11]!.month).toBe('2026-12');
    expect(summary.byMonth.every((entry) => entry.total === 0)).toBe(true);
  });

  it('files realised revenue in the month it was closed, and drops months outside the window', () => {
    const summary = summariseRevenue(
      [
        row('done', 1200, '2026-12-04T10:00:00Z'),
        row('done', 800, '2026-10-04T10:00:00Z'),
        row('done', 5000, '2025-01-04T10:00:00Z'),
      ],
      12,
      NOW,
    );

    const byMonth = Object.fromEntries(summary.byMonth.map((entry) => [entry.month, entry.total]));
    expect(byMonth['2026-12']).toBe(1200);
    expect(byMonth['2026-10']).toBe(800);
    // Realised is the all-time figure; the chart only shows the window.
    expect(summary.realised).toBe(7000);
    expect(byMonth['2025-01']).toBeUndefined();
  });

  it('does not put open work in the monthly revenue chart', () => {
    const summary = summariseRevenue([row('new', 4000, null)], 12, NOW);
    expect(summary.byMonth.find((entry) => entry.month === '2026-12')?.total).toBe(0);
    expect(summary.pipeline).toBe(4000);
  });

  it('keeps a done request with no closing date in realised, out of every month', () => {
    // Rows closed before this column existed, if the backfill never reached them.
    const summary = summariseRevenue([row('done', 700, null), row('done', 300, '2026-11-02T10:00:00Z')], 12, NOW);

    expect(summary.realised).toBe(1000);
    const total = summary.byMonth.reduce((sum, entry) => sum + entry.total, 0);
    // The dated row is charted; the undated one is not invented into a month.
    expect(total).toBe(300);
    expect(summary.byMonth.find((entry) => entry.month === '2026-11')?.total).toBe(300);
  });

  it('counts a request that left Done as pipeline again, with no month', () => {
    // The trigger clears closed_at when the status goes back to in_progress.
    const summary = summariseRevenue(
      [row('in_progress', 2500, null), row('done', 400, '2026-12-01T10:00:00Z')],
      12,
      NOW,
    );

    expect(summary.pipeline).toBe(2500);
    expect(summary.realised).toBe(400);
    expect(summary.byMonth.find((entry) => entry.month === '2026-12')?.total).toBe(400);
  });

  it('keys months and windows the way the calendar does', () => {
    expect(monthKey('2026-03-09T10:00:00Z')).toBe('2026-03');
    expect(lastMonths(3, NOW)).toEqual(['2026-10', '2026-11', '2026-12']);
    // Across a year boundary.
    expect(lastMonths(3, new Date('2026-01-20T10:00:00Z'))).toEqual(['2025-11', '2025-12', '2026-01']);
  });
});

describe('mock repository: revenue', () => {
  it('adds up the same rows the request list shows', async () => {
    const [revenue, done, all] = await Promise.all([
      mockRepository.getRevenue(12),
      mockRepository.listRequests({ page: 1, pageSize: 1000, status: ['done'] }),
      mockRepository.listRequests({ page: 1, pageSize: 1000 }),
    ]);

    const doneTotal = done.rows.reduce((sum, record) => sum + (record.amount ?? 0), 0);
    const openTotal = all.rows
      .filter((record) => ['new', 'in_progress', 'waiting'].includes(record.status))
      .reduce((sum, record) => sum + (record.amount ?? 0), 0);

    expect(done.total).toBeLessThanOrEqual(1000);
    expect(revenue.realised).toBe(doneTotal);
    expect(revenue.pipeline).toBe(openTotal);
    expect(revenue.average).toBeGreaterThan(0);
  });

  it('returns twelve monthly buckets for a twelve-month window', async () => {
    const revenue = await mockRepository.getRevenue(12);
    expect(revenue.byMonth).toHaveLength(12);
    expect(revenue.byMonth.at(-1)!.month).toBe(monthKey(new Date()));
    // Some month in the window carries realised money in the demo data.
    expect(revenue.byMonth.some((entry) => entry.total > 0)).toBe(true);
  });

  it('carries a closing date on every done row and none on an open one', async () => {
    const done = await mockRepository.listRequests({ page: 1, pageSize: 50, status: ['done'] });
    const open = await mockRepository.listRequests({ page: 1, pageSize: 50, status: ['in_progress'] });

    expect(done.rows.every((record) => typeof record.closed_at === 'string')).toBe(true);
    expect(open.rows.every((record) => record.closed_at === null)).toBe(true);
    // Closed after it was created, and not in the future.
    for (const record of done.rows) {
      expect(record.closed_at! >= record.created_at).toBe(true);
      expect(new Date(record.closed_at!).getTime()).toBeLessThanOrEqual(Date.now());
    }
  });

  it('spreads realised money over more than one month, as the seed does', async () => {
    const revenue = await mockRepository.getRevenue(12);
    const monthsWithMoney = revenue.byMonth.filter((entry) => entry.total > 0);
    expect(monthsWithMoney.length).toBeGreaterThan(3);
  });
});
