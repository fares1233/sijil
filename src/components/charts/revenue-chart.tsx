'use client';

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatAmount, formatAmountCompact, formatMonth } from '@/lib/format';
import { CHART_AXIS, CHART_GRID, SERIES_COLOR } from '@/lib/chart-colors';
import { useReducedMotion } from '@/lib/hooks/use-reduced-motion';
import { useStableData } from '@/lib/hooks/use-stable-data';
import { ChartFrame, ChartTooltip } from './chart-frame';

/**
 * Realised revenue per month.
 *
 * Bars rather than a line: the months are discrete periods, not a continuous
 * series, and the reader is comparing one month with the next. Everything else
 * follows the chart language already in the app - the same grid, axis and
 * series tokens, the axis reversed in Arabic so time still runs towards the end
 * of the line, and the same enter animation, off under prefers-reduced-motion.
 */
export function RevenueChart({
  title,
  subtitle,
  data,
  locale,
  testId,
  height = 200,
}: {
  title: string;
  subtitle?: string;
  data: { month: string; total: number }[];
  locale: string;
  testId: string;
  height?: number;
}) {
  const rtl = locale === 'ar';
  const rows = useStableData(data);
  const animate = !useReducedMotion();

  return (
    <ChartFrame testId={testId} title={title} subtitle={subtitle}>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} margin={{ top: 8, right: 8, bottom: 4, left: 4 }}>
          <CartesianGrid stroke={CHART_GRID} strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="month"
            reversed={rtl}
            tick={{ fontSize: 10, fill: CHART_AXIS }}
            tickFormatter={(value: string) => formatMonth(value, locale)}
            interval="preserveStartEnd"
            minTickGap={18}
            tickMargin={4}
            height={24}
            axisLine={{ stroke: CHART_GRID }}
            tickLine={false}
          />
          <YAxis
            orientation={rtl ? 'right' : 'left'}
            allowDecimals={false}
            tick={{ fontSize: 10, fill: CHART_AXIS }}
            tickFormatter={(value: number) => formatAmountCompact(value, locale)}
            tickMargin={4}
            axisLine={{ stroke: CHART_GRID }}
            tickLine={false}
            width={54}
          />
          <Tooltip
            cursor={{ fill: 'var(--chart-grid)', fillOpacity: 0.35 }}
            labelFormatter={(value) => formatMonth(String(value), locale, true)}
            content={<ChartTooltip format={(value) => formatAmount(value, locale)} />}
          />
          <Bar
            dataKey="total"
            fill={SERIES_COLOR}
            radius={[4, 4, 0, 0]}
            maxBarSize={34}
            isAnimationActive={animate}
            animationBegin={0}
            animationDuration={750}
            animationEasing="ease-out"
          />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
