import { describe, expect, it } from 'vitest';
import { isOverdue } from '@/lib/requests';

describe('isOverdue', () => {
  it('flags an open request whose due date has passed', () => {
    expect(isOverdue('2026-01-01', 'in_progress', '2026-12-21')).toBe(true);
  });

  it('ignores finished and canceled requests', () => {
    expect(isOverdue('2026-01-01', 'done', '2026-12-21')).toBe(false);
    expect(isOverdue('2026-01-01', 'canceled', '2026-12-21')).toBe(false);
  });

  it('ignores missing dates and future dates', () => {
    expect(isOverdue(null, 'new', '2026-12-21')).toBe(false);
    expect(isOverdue('2026-12-31', 'new', '2026-12-21')).toBe(false);
  });
});
