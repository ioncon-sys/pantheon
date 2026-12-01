import { describe, expect, it } from 'vitest';
import { bolt, maxFlashesPerSecond, mulberry32, TIMELINES } from '../src/game/lightning';

describe('lightning', () => {
  it('never flashes more than 3 times in a second, and grows from level-up to summit', () => {
    for (const t of Object.values(TIMELINES)) expect(maxFlashesPerSecond(t.strikes)).toBeLessThanOrEqual(3);
    expect(TIMELINES.level_up.durationMs).toBe(1200);
    expect(TIMELINES.ascension.durationMs).toBe(2000);
    expect(TIMELINES.summit.durationMs).toBe(3000);
    expect(TIMELINES.summit.scale).toBeGreaterThan(TIMELINES.ascension.scale);
    expect(TIMELINES.ascension.scale).toBeGreaterThan(TIMELINES.level_up.scale);
  });

  it('a bolt is a connected channel from top to bottom, with branches', () => {
    const segs = bolt(mulberry32(7), 200, 0, 180, 800, 12);
    const main = segs.filter((s) => s.depth === 0);
    expect(main[0]).toMatchObject({ x1: 200, y1: 0 });
    expect(main.at(-1)).toMatchObject({ x2: 180, y2: 800 });
    for (let i = 1; i < main.length; i++) {
      expect(main[i]!.x1).toBeCloseTo(main[i - 1]!.x2);
      expect(main[i]!.y1).toBeCloseTo(main[i - 1]!.y2);
    }
    expect(segs.some((s) => s.depth > 0)).toBe(true);
  });

  it('is reproducible from a seed', () => {
    expect(bolt(mulberry32(3), 0, 0, 0, 500, 10)).toEqual(bolt(mulberry32(3), 0, 0, 0, 500, 10));
  });
});
