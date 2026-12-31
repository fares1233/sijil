import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ClientStatusBadge, PriorityLabel, RequestStatusBadge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';

describe('badges', () => {
  it('renders the translated status label it is given', () => {
    render(<RequestStatusBadge status="in_progress" label="شغال عليه" />);
    expect(screen.getByText('شغال عليه')).toBeInTheDocument();
  });

  it('colours the client status by state', () => {
    render(<ClientStatusBadge status="paused" label="Paused" />);
    const badge = screen.getByText('Paused');
    expect(badge.className).toContain('amber');
  });

  it('shows a priority dot next to the label', () => {
    const { container } = render(<PriorityLabel priority="high" label="High" />);
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(container.querySelector('.bg-rose-500')).not.toBeNull();
  });
});

describe('empty state', () => {
  it('renders the title, the body and the action it is given', () => {
    render(
      <EmptyState
        title="مفيش طلبات مطابقة"
        body="جرّب تشيل الفلاتر"
        action={<button type="button">إضافة</button>}
      />,
    );

    expect(screen.getByText('مفيش طلبات مطابقة')).toBeInTheDocument();
    expect(screen.getByText('جرّب تشيل الفلاتر')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'إضافة' })).toBeInTheDocument();
  });
});
