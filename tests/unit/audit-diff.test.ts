import { describe, expect, it } from 'vitest';
import { buildChangeRows } from '@/lib/audit-diff';
import { formatAmount } from '@/lib/format';

const STATUS: Record<string, string> = {
  new: 'جديد',
  in_progress: 'قيد التنفيذ',
  waiting: 'مستني',
  done: 'منتهي',
  canceled: 'ملغي',
};

const lookups = {
  locale: 'ar',
  statusLabel: (value: string) => STATUS[value] ?? value,
  priorityLabel: (value: string) => (value === 'high' ? 'عالية' : value),
  names: { 'u-1': 'مريم عبد الرحمن' },
};

describe('buildChangeRows', () => {
  it('renders a status change as the old and the new label, in the app locale', () => {
    const { rows } = buildChangeRows(
      {
        changed_fields: ['status'],
        before: { status: 'in_progress' },
        after: { status: 'done' },
      },
      lookups,
    );

    expect(rows).toEqual([
      {
        field: 'status',
        before: 'قيد التنفيذ',
        after: 'منتهي',
        beforeEmpty: false,
        afterEmpty: false,
      },
    ]);
  });

  it('renders both amounts formatted as EGP, not as raw numbers', () => {
    const { rows } = buildChangeRows(
      {
        changed_fields: ['amount'],
        before: { amount: 1200 },
        after: { amount: 1500 },
      },
      lookups,
    );

    expect(rows[0]?.before).toBe(formatAmount(1200, 'ar'));
    expect(rows[0]?.after).toBe(formatAmount(1500, 'ar'));
    expect(rows[0]?.after).toContain('1,500');
    expect(rows[0]?.after).not.toBe('1500');
  });

  it('pulls updated_at out of the field rows and keeps it as one timestamp', () => {
    const { rows, updatedAt } = buildChangeRows(
      {
        changed_fields: ['status', 'updated_at'],
        before: { status: 'new', updated_at: '2026-12-01T09:00:00.000Z' },
        after: { status: 'done', updated_at: '2026-12-02T11:30:00.000Z' },
      },
      lookups,
    );

    expect(rows.map((row) => row.field)).toEqual(['status']);
    expect(updatedAt).toBeTruthy();
    expect(updatedAt).toContain('2026');
  });

  it('resolves an assignee id to a name', () => {
    const { rows } = buildChangeRows(
      {
        changed_fields: ['assignee_id'],
        before: { assignee_id: null },
        after: { assignee_id: 'u-1' },
      },
      lookups,
    );

    expect(rows[0]?.before).toBe('—');
    expect(rows[0]?.beforeEmpty).toBe(true);
    expect(rows[0]?.after).toBe('مريم عبد الرحمن');
  });

  it('formats due dates in the app date format', () => {
    const { rows } = buildChangeRows(
      {
        changed_fields: ['due_date'],
        before: { due_date: '2026-12-01' },
        after: { due_date: '2026-12-20' },
      },
      lookups,
    );

    expect(rows[0]?.before).toMatch(/2026/);
    expect(rows[0]?.after).toMatch(/2026/);
    expect(rows[0]?.after).not.toBe('2026-12-20');
  });

  it('keeps an unknown field readable instead of dropping it', () => {
    const { rows } = buildChangeRows(
      {
        changed_fields: ['notes'],
        before: { notes: null },
        after: { notes: 'اتصل بالعميل' },
      },
      lookups,
    );

    expect(rows[0]).toMatchObject({ field: 'notes', after: 'اتصل بالعميل', beforeEmpty: true });
  });
});
