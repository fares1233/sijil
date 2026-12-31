'use client';

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatNumber } from '@/lib/format';
import { CHART_AXIS, CHART_GRID, SERIES_COLOR } from '@/lib/chart-colors';
import { useReducedMotion } from '@/lib/hooks/use-reduced-motion';
import { useStableData } from '@/lib/hooks/use-stable-data';
import { ChartFrame, ChartTooltip } from './chart-frame';

/**
 * Requests created per day.
 *
 * In RTL the time axis is reversed so the newest day still sits where the eye
 * ends the line, and the numbers on the axis keep Latin digits like the rest of
 * the app.
 */
export function TrendChart({
  title,
  subtitle,
  data,
  locale,
  unitSuffix,
  testId,
  width,
  height = 240,
}: {
  title: string;
  subtitle?: string;
  data: { date: string; count: number }[];
  locale: string;
  unitSuffix: string;
  testId: string;
  width?: number;
  height?: number;
}) {
  const rtl = locale === 'ar';
  const rows = useStableData(data);
  const animate = !useReducedMotion();
  const chart = (
    <AreaChart width={width} height={height} data={rows} margin={{ top: 8, right: 8, bottom: 4, left: 4 }}>
      <CartesianGrid stroke={CHART_GRID} strokeDasharray="3 3" vertical={false} />
      <XAxis
        dataKey="date"
        reversed={rtl}
        tick={{ fontSize: 10, fill: CHART_AXIS }}
        tickFormatter={(value: string) => formatDate(value, locale)}
        interval="preserveStartEnd"
        minTickGap={28}
        tickMargin={4}
        height={24}
        axisLine={{ stroke: CHART_GRID }}
        tickLine={false}
      />
      <YAxis
        orientation={rtl ? 'right' : 'left'}
        allowDecimals={false}
        tick={{ fontSize: 10, fill: CHART_AXIS }}
        tickMargin={4}
        axisLine={{ stroke: CHART_GRID }}
        tickLine={false}
        width={30}
      />
      <Tooltip
        labelFormatter={(value) => formatDate(String(value), locale)}
        content={<ChartTooltip format={(value) => `${formatNumber(value, locale)} ${unitSuffix}`} />}
      />
      <Area
        type="monotone"
        dataKey="count"
        stroke={SERIES_COLOR}
        fill={SERIES_COLOR}
        fillOpacity={0.12}
        strokeWidth={2}
        isAnimationActive={animate}
        animationBegin={0}
        animationDuration={800}
        animationEasing="ease-out"
      />
    </AreaChart>
  );

  return (
    <ChartFrame testId={testId} title={title} subtitle={subtitle}>
      {width ? chart : <ResponsiveContainer width="100%" height={height}>{chart}</ResponsiveContainer>}
    </ChartFrame>
  );
}
