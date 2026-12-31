import type { Priority, RequestStatus } from '@/lib/data/types';

/**
 * One place for chart colour.
 *
 * The hex values are the same palette the badges use, stated once here so a
 * donut slice and its badge in a table read as the same thing. Charts cannot
 * use Tailwind classes (the SVG needs a paint value), so the palette lives as
 * data and every chart imports it. The three values that have to change with
 * the theme are CSS variables instead, defined in globals.css.
 */
export const STATUS_COLORS: Record<RequestStatus, string> = {
  new: '#0ea5e9', // sky-500
  in_progress: '#f59e0b', // amber-500
  waiting: '#8b5cf6', // violet-500
  done: '#10b981', // emerald-500
  canceled: '#94a3b8', // slate-400
};

export const PRIORITY_COLORS: Record<Priority, string> = {
  high: '#f43f5e', // rose-500
  normal: '#0ea5e9', // sky-500
  low: '#cbd5e1', // slate-300
};

/** The single-series colour for trends and bars. */
export const SERIES_COLOR = 'var(--chart-series)';
export const SERIES_COLOR_SOFT = 'var(--chart-series-soft)';

/* Grid and axis are the two values that must move with the theme: a light grey
   line disappears on the dark canvas. They are CSS variables, so the same chart
   code draws both themes and the values live in globals.css with the rest. */
export const CHART_GRID = 'var(--chart-grid)';
export const CHART_AXIS = 'var(--chart-axis)';
