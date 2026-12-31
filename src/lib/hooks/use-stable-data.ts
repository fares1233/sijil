'use client';

import { useRef } from 'react';

/**
 * Keeps the same array identity while its contents are equal.
 *
 * Recharts plays its enter animation whenever the `data` prop is a new array,
 * and a server render hands the chart a fresh one every time - so without this,
 * any unrelated re-render (a filter change elsewhere, a revalidate) would replay
 * the animation. With it, the animation belongs to the chart appearing and to
 * the data actually changing.
 */
export function useStableData<T>(data: T): T {
  const key = JSON.stringify(data);
  const stable = useRef({ key, data });

  if (stable.current.key !== key) {
    stable.current = { key, data };
  }

  return stable.current.data;
}
