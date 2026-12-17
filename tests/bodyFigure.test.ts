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
import { regionNear } from '../src/ui/body/hit';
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

describe('tapping a muscle on a statue', () => {
  it('picks the muscle under the point', () => {
    expect(regionNear(FRONT.outlines, 105, 180, 0)).toEqual({ region: 'chest', distance: 0 });
    expect(regionNear(FRONT.outlines, 141, 270, 0)?.region).toBe('abs');
    expect(regionNear(BACK.outlines, 100, 250, 0)?.region).toBe('lats');
    expect(regionNear(BACK.outlines, 110, 380, 0)?.region).toBe('glutes');
  });

  it('forgives a tap that lands just outside a muscle', () => {
    expect(regionNear(FRONT.outlines, 8, 330, 0)).toBeUndefined();
    const near = regionNear(FRONT.outlines, 8, 330, 30)!;
    expect(near.region).toBe('forearms');
    expect(near.distance).toBeGreaterThan(0);
    expect(near.distance).toBeLessThanOrEqual(30);
  });

  it('picks nothing when the tap is far from every muscle', () => {
    expect(regionNear(FRONT.outlines, 140, 20, 30)).toBeUndefined();
    expect(regionNear(BACK.outlines, 270, 600, 30)).toBeUndefined();
  });

  it('prefers the muscle that was hit over a closer miss, and the top one where outlines overlap', () => {
    const outlines = [['chest', '0,0 10,0 10,10 0,10'], ['abs', '5,5 20,5 20,20 5,20'], ['lats', '30,0 40,0 40,10 30,10']] as const;
    expect(regionNear(outlines, 2, 2, 50)?.region).toBe('chest');
    expect(regionNear(outlines, 7, 7, 50)?.region).toBe('abs');
    expect(regionNear(outlines, 27, 5, 5)).toEqual({ region: 'lats', distance: 3 });
  });
});
