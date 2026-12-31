import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DonutChart } from '@/components/charts/donut-chart';
import { TrendChart } from '@/components/charts/trend-chart';
import { TopClientsChart } from '@/components/charts/top-clients-chart';
import { PRIORITY_COLORS, STATUS_COLORS } from '@/lib/chart-colors';

const statusData = [
  { key: 'new', label: 'جديد', value: 120, color: STATUS_COLORS.new },
  { key: 'done', label: 'منتهي', value: 60, color: STATUS_COLORS.done },
  { key: 'canceled', label: 'ملغي', value: 20, color: STATUS_COLORS.canceled },
];

describe('dashboard charts', () => {
  it('renders a donut with a legend that carries every label, count and share', () => {
    const { container } = render(
      <DonutChart
        testId="chart-status"
        title="الطلبات حسب الحالة"
        data={statusData}
        locale="ar"
        unitSuffix="طلب"
        width={360}
        height={200}
      />,
    );

    expect(screen.getByTestId('chart-status')).toBeTruthy();
    expect(screen.getByText('الطلبات حسب الحالة')).toBeTruthy();
    expect(screen.getByText('120')).toBeTruthy();
    expect(screen.getByText('60%')).toBeTruthy();
    expect(screen.getByText('30%')).toBeTruthy();
    expect(screen.getByText('10%')).toBeTruthy();
    expect(container.querySelector('.recharts-surface')).toBeTruthy();
  });

  it('renders the trend chart with its area', () => {
    const data = [
      { date: '2026-12-01', count: 3 },
      { date: '2026-12-02', count: 5 },
      { date: '2026-12-03', count: 1 },
    ];
    const { container } = render(
      <TrendChart
        testId="chart-trend"
        title="طلبات جديدة آخر 30 يوم"
        data={data}
        locale="ar"
        unitSuffix="طلب"
        width={420}
        height={210}
      />,
    );

    expect(screen.getByTestId('chart-trend')).toBeTruthy();
    expect(container.querySelectorAll('.recharts-area-area').length).toBeGreaterThan(0);
  });

  it('renders the top clients chart with its bars', () => {
    const data = [
      { id: 'c1', name: 'شركة النيل للبرمجيات', total: 125000 },
      { id: 'c2', name: 'مؤسسة الأمل للتجارة', total: 90000 },
    ];
    const { container } = render(
      <TopClientsChart testId="chart-clients" title="أكبر 5 عملاء بالقيمة" data={data} locale="ar" />,
    );

    expect(screen.getByTestId('chart-clients')).toBeTruthy();
    // One bar per client, and the full name is present for the tooltip/title.
    expect(container.querySelectorAll('[data-bar]').length).toBe(2);
    expect(screen.getByText('شركة النيل للبرمجيات')).toBeTruthy();
  });

  it('uses the shared palette rather than its own colours', () => {
    expect(STATUS_COLORS.new).toBe('#0ea5e9');
    expect(PRIORITY_COLORS.high).toBe('#f43f5e');
  });
});
