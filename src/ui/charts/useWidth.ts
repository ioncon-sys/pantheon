import { useEffect, useRef, useState } from 'react';

/** Width of an element, kept current with a ResizeObserver, so SVG text stays crisp at any size. */
export function useWidth<T extends HTMLElement>(fallback = 350) {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(fallback);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** Axis ticks 0, half and a clean top at or above the data maximum. */
export function niceTicks(max: number): number[] {
  if (max <= 0) return [0, 1];
  const mag = 10 ** Math.floor(Math.log10(max));
  const top = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((t) => t >= max)!;
  return [0, top / 2, top];
}

/** Three ticks around the data on even numbers, at least 4 units apart (for trends that never touch zero). */
export function tightTicks(min: number, max: number): number[] {
  const lo = Math.floor((min - 1) / 2) * 2;
  const hi = Math.max(lo + 4, Math.ceil((max + 1) / 2) * 2);
  return [lo, (lo + hi) / 2, hi];
}

export const compactNum = (n: number) =>
  n >= 10_000 ? new Intl.NumberFormat('en-CA', { notation: 'compact', maximumFractionDigits: 1 }).format(n) : new Intl.NumberFormat('en-CA').format(Math.round(n));
