import type { Outline } from './figure';
import type { Region } from './regions';

type Point = readonly [number, number];

const corners = (points: string): Point[] => points.split(' ').map((p) => p.split(',').map(Number) as unknown as Point);

/** Even-odd ray test: is the point inside the outline? */
function inside(poly: readonly Point[], x: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Shortest distance from the point to the outline's edge. */
function toEdge(poly: readonly Point[], x: number, y: number): number {
  let best = Infinity;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[j]!;
    const [bx, by] = poly[i]!;
    const len = (bx - ax) ** 2 + (by - ay) ** 2;
    const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / len));
    best = Math.min(best, Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)));
  }
  return best;
}

export interface Hit {
  region: Region;
  /** 0 when the point is on the muscle itself. */
  distance: number;
}

/**
 * The muscle under a point on one statue, in the statue's own pixel grid. A fingertip often lands
 * just outside a small outline, so a miss still picks the closest muscle within `reach`.
 * Where outlines overlap, the one drawn last (on top) wins.
 */
export function regionNear(outlines: readonly Outline[], x: number, y: number, reach: number): Hit | undefined {
  let best: Hit | undefined;
  for (const [region, points] of outlines) {
    const poly = corners(points);
    const distance = inside(poly, x, y) ? 0 : toEdge(poly, x, y);
    if (distance <= reach && (!best || distance <= best.distance)) best = { region, distance };
  }
  return best;
}
