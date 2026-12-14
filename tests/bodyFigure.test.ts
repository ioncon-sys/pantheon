import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/assets/body/front-cold.webp', () => ({ default: 'front-cold' }));
vi.mock('../src/assets/body/front-heat1.webp', () => ({ default: 'front-heat1' }));
vi.mock('../src/assets/body/front-heat2.webp', () => ({ default: 'front-heat2' }));
vi.mock('../src/assets/body/front-heat3.webp', () => ({ default: 'front-heat3' }));
vi.mock('../src/assets/body/front-heat4.webp', () => ({ default: 'front-heat4' }));
vi.mock('../src/assets/body/back-cold.webp', () => ({ default: 'back-cold' }));
vi.mock('../src/assets/body/back-heat1.webp', () => ({ default: 'back-heat1' }));
vi.mock('../src/assets/body/back-heat2.webp', () => ({ default: 'back-heat2' }));
vi.mock('../src/assets/body/back-heat3.webp', () => ({ default: 'back-heat3' }));
vi.mock('../src/assets/body/back-heat4.webp', () => ({ default: 'back-heat4' }));

import { BACK, FIGURE_H, FIGURE_W, FRONT } from '../src/ui/body/figure';
import { REGION_NAME, VOLUME_STEPS, type Region } from '../src/ui/body/regions';

describe('statue muscle outlines', () => {
  it('draws every region on at least one statue', () => {
    const drawn = new Set([...FRONT.outlines, ...BACK.outlines].map(([region]) => region));
    expect([...drawn].sort()).toEqual((Object.keys(REGION_NAME) as Region[]).sort());
  });

  it('keeps every outline on the image', () => {
    for (const [region, points] of [...FRONT.outlines, ...BACK.outlines]) {
      const pairs = points.split(' ').map((p) => p.split(',').map(Number));
      expect(pairs.length, region).toBeGreaterThanOrEqual(3);
      for (const [x, y] of pairs) {
        expect(x, region).toBeGreaterThanOrEqual(0);
        expect(x, region).toBeLessThanOrEqual(FIGURE_W);
        expect(y, region).toBeGreaterThanOrEqual(0);
        expect(y, region).toBeLessThanOrEqual(FIGURE_H);
      }
    }
  });

  it('has one heat image for each step above none', () => {
    expect(FRONT.heat).toHaveLength(VOLUME_STEPS.length + 1);
    expect(BACK.heat).toHaveLength(VOLUME_STEPS.length + 1);
  });
});
