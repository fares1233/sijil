'use client';

import { useEffect, useState } from 'react';
import { formatAmount } from '@/lib/format';
import { SERIES_COLOR } from '@/lib/chart-colors';
import { useReducedMotion } from '@/lib/hooks/use-reduced-motion';
import { ChartFrame } from './chart-frame';

/**
 * The five clients worth the most, as a horizontal bar chart.
 *
 * Drawn in HTML rather than SVG on purpose. Recharts puts its category axis
 * against the plot edge in an RTL document and the labels land on top of the
 * bars, pale text on teal. A category label is the one thing in this panel that
 * must be readable, so the bars are CSS and the labels sit outside them, on the
 * reading side of the locale, one line each with an ellipsis and the full name
 * in the title. Bars grow from `start`, the right edge in Arabic and the left in
 * English, so nothing overlaps at any width.
 */
export function TopClientsChart({
  title,
  subtitle,
  data,
  locale,
  testId,
}: {
  title: string;
  subtitle?: string;
  data: { id: string; name: string; total: number }[];
  locale: string;
  testId: string;
}) {
  const reduced = useReducedMotion();
  // Bars start at zero and grow on the next frame, so the first paint is the
  // same transition the donut and the trend line play. Reduced motion gets the
  // final width immediately.
  const [grown, setGrown] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setGrown(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const max = Math.max(...data.map((row) => row.total), 1);
  // Three ticks, not five: with currency text a five-tick row collides on a
  // narrow card, and a reader only needs the start, the middle and the top.
  const ticks = [0, 0.5, 1].map((step) => Math.round(max * step));

  return (
    <ChartFrame testId={testId} title={title} subtitle={subtitle}>
      <ul className="mt-1 space-y-2">
        {data.map((row) => (
          <li key={row.id} className="flex items-center gap-2">
            <span
              title={row.name}
              className="w-[8.5rem] shrink-0 truncate text-[11.5px] text-fg-3"
            >
              {row.name}
            </span>
            <span className="relative h-5 flex-1 overflow-hidden rounded bg-canvas">
              <span
                data-bar={row.id}
                className="absolute inset-y-0 start-0 rounded transition-[width] duration-700 ease-out motion-reduce:transition-none"
                style={{
                  backgroundColor: SERIES_COLOR,
                  width: `${grown || reduced ? Math.max(2, (row.total / max) * 100) : 0}%`,
                }}
              />
            </span>
            <span className="nums w-24 shrink-0 text-end text-[11px] text-muted">
              {formatAmount(row.total, locale)}
            </span>
          </li>
        ))}
      </ul>

      <div className="mt-1.5 flex items-center gap-2 border-t border-line-soft pt-1">
        <span className="w-[8.5rem] shrink-0" />
        <span className="nums flex flex-1 justify-between text-[10px] text-faint">
          {ticks.map((tick, index) => (
            <span key={`${tick}-${index}`}>{formatAmount(tick, locale)}</span>
          ))}
        </span>
        <span className="w-24 shrink-0" />
      </div>
    </ChartFrame>
  );
}
