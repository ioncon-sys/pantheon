import type { Celebration } from '../config/game';

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** 0 for the main channel, 1+ for branches. */
  depth: number;
}

/** Small seeded PRNG so a strike can be reproduced in tests. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A branching bolt by midpoint displacement: split each segment, push the midpoint sideways,
 * and now and then fork a thinner branch that carries on downwards.
 */
export function bolt(rand: () => number, x1: number, y1: number, x2: number, y2: number, detail: number, depth = 0, out: Segment[] = []): Segment[] {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < detail) {
    out.push({ x1, y1, x2, y2, depth });
    return out;
  }
  const off = (rand() - 0.5) * len * 0.42;
  const mx = (x1 + x2) / 2 - (dy / len) * off;
  const my = (y1 + y2) / 2 + (dx / len) * off;
  bolt(rand, x1, y1, mx, my, detail, depth, out);
  bolt(rand, mx, my, x2, y2, detail, depth, out);
  if (depth < 2 && len > detail * 6 && rand() < 0.38) {
    const angle = Math.atan2(dy, dx) + (rand() < 0.5 ? -1 : 1) * (0.35 + rand() * 0.5);
    const blen = len * (0.35 + rand() * 0.35);
    bolt(rand, mx, my, mx + Math.cos(angle) * blen, my + Math.sin(angle) * blen, detail, depth + 1, out);
  }
  return out;
}

export interface Timeline {
  durationMs: number;
  /** When each strike starts. Each strike is one flash. */
  strikes: number[];
  /** How long one strike stays visible. */
  strikeMs: number;
  /** Bolts per strike and their thickness. */
  bolts: number;
  scale: number;
  flashAlpha: number;
}

/** SPEC 10: level-up about 1.2 s, ascension about 2 s and larger, the summit about 3 s, biggest and brightest. */
export const TIMELINES: Record<Exclude<Celebration, 'none'>, Timeline> = {
  level_up: { durationMs: 1200, strikes: [0, 480], strikeMs: 260, bolts: 1, scale: 1, flashAlpha: 0.16 },
  ascension: { durationMs: 2000, strikes: [0, 480, 960], strikeMs: 300, bolts: 2, scale: 1.45, flashAlpha: 0.26 },
  summit: { durationMs: 3000, strikes: [0, 520, 1040, 1560], strikeMs: 340, bolts: 3, scale: 1.9, flashAlpha: 0.4 },
};

/** Most flashes starting inside any one-second window. WCAG 2.3.1: never more than 3. */
export function maxFlashesPerSecond(strikes: number[]): number {
  return Math.max(0, ...strikes.map((s) => strikes.filter((x) => x >= s && x < s + 1000).length));
}
