'use client';

import { useEffect, useState } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/**
 * Whether the person asked the system to calm animations down.
 *
 * Starts at `false` on both sides of hydration and reads the real preference in
 * the effect. Reading `matchMedia` during the first render looks tidier but the
 * server cannot know the answer, so it renders one thing and the browser the
 * other: React then treats the mismatch as a hydration failure and the subtree
 * that carries the charts never gets its effects, which is exactly how the bars
 * ended up stuck at zero width. The listener keeps the value live afterwards.
 */
export function useReducedMotion() {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (!window.matchMedia) return;
    const list = window.matchMedia(QUERY);
    const onChange = (event: MediaQueryListEvent) => setReduced(event.matches);
    setReduced(list.matches);
    list.addEventListener('change', onChange);
    return () => list.removeEventListener('change', onChange);
  }, []);

  return reduced;
}
