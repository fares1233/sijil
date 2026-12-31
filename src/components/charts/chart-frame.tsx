'use client';

import type { ReactNode } from 'react';

/**
 * The frame every dashboard chart shares: a heading, the plot, and a legend or
 * note underneath. It also owns the RTL decision, so no chart has to guess.
 */
export function ChartFrame({
  title,
  subtitle,
  children,
  legend,
  testId,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  legend?: ReactNode;
  testId: string;
}) {
  return (
    <div data-testid={testId} className="min-w-0">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-[13.5px] font-semibold text-fg">{title}</h2>
        {subtitle ? <span className="text-[11px] text-faint">{subtitle}</span> : null}
      </div>
      <div className="mt-2 w-full min-w-0">{children}</div>
      {legend ? <div className="mt-2">{legend}</div> : null}
    </div>
  );
}

/** A tooltip that reads as plain text in either direction. */
export function ChartTooltip({
  active,
  payload,
  label,
  format,
}: {
  active?: boolean;
  payload?: { value?: number | string; name?: string }[];
  label?: string | number;
  format: (value: number) => string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  const value = Number(payload[0]?.value ?? 0);

  return (
    <div
      dir="auto"
      className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-[11.5px] shadow-sm"
    >
      {label !== undefined ? <p className="font-medium text-fg-3">{label}</p> : null}
      <p className="nums text-fg">{format(value)}</p>
    </div>
  );
}
