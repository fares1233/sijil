'use client';

import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import { formatNumber } from '@/lib/format';
import { CHART_GRID } from '@/lib/chart-colors';
import { useReducedMotion } from '@/lib/hooks/use-reduced-motion';
import { useStableData } from '@/lib/hooks/use-stable-data';
import { ChartFrame, ChartTooltip } from './chart-frame';

export type DonutDatum = { key: string; label: string; value: number; color: string };

/**
 * Requests split by one dimension.
 *
 * The legend is plain HTML, not an SVG legend: it carries the count and the
 * share, it wraps on narrow screens, and it reads in the document direction
 * without mirroring. The pie itself is direction-neutral.
 */
export function DonutChart({
  title,
  subtitle,
  data,
  locale,
  unitSuffix,
  testId,
  width,
  height = 200,
}: {
  title: string;
  subtitle?: string;
  data: DonutDatum[];
  locale: string;
  /** What one slice counts, e.g. "طلب". Rendered next to the number in the tooltip. */
  unitSuffix: string;
  testId: string;
  width?: number;
  height?: number;
}) {
  const rows = useStableData(data);
  const animate = !useReducedMotion();
  const total = rows.reduce((sum, item) => sum + item.value, 0);
  const chart = (
    <PieChart width={width} height={height}>
      <Pie
        data={rows}
        dataKey="value"
        nameKey="label"
        innerRadius="58%"
        outerRadius="88%"
        paddingAngle={1.5}
        stroke={CHART_GRID}
        strokeWidth={1}
        isAnimationActive={animate}
        animationBegin={0}
        animationDuration={750}
        animationEasing="ease-out"
      >
        {rows.map((item) => (
          <Cell key={item.key} fill={item.color} />
        ))}
      </Pie>
      <Tooltip
        content={
          <ChartTooltip format={(value) => `${formatNumber(value, locale)} ${unitSuffix}`} />
        }
      />
    </PieChart>
  );

  return (
    <ChartFrame
      testId={testId}
      title={title}
      subtitle={subtitle}
      legend={
        <ul className="space-y-1">
          {rows.map((item) => {
            const share = total === 0 ? 0 : Math.round((item.value / total) * 100);
            return (
              <li key={item.key} className="flex items-baseline gap-2 text-[11.5px]">
                <span
                  aria-hidden
                  className="mt-0.5 h-2 w-2 shrink-0 rounded-full"
                  style={{ backgroundColor: item.color }}
                />
                <span className="min-w-0 flex-1 truncate text-muted">{item.label}</span>
                <span className="nums font-medium text-fg">{formatNumber(item.value, locale)}</span>
                <span className="nums w-9 text-end text-faint">{`${share}%`}</span>
              </li>
            );
          })}
        </ul>
      }
    >
      {width ? chart : <ResponsiveContainer width="100%" height={height}>{chart}</ResponsiveContainer>}
    </ChartFrame>
  );
}
