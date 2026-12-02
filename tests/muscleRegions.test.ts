import { describe, expect, it } from 'vitest';
import { seed } from '../src/seed/load';
import { muscleMap, regionSets, regionsFor, volumeStep } from '../src/ui/body/regions';

describe('muscle regions', () => {
  it('maps every muscle named in the seed to at least one region', () => {
    const muscles = new Set(seed.sessions.flatMap((s) => s.items.flatMap((i) => i.muscles ?? [])));
    const unmapped = [...muscles].filter((m) => regionsFor(m).length === 0);
    expect(unmapped).toEqual([]);
  });
  it('reads specific names before general ones', () => {
    expect(regionsFor('rear delts')).toEqual(['rearDelt']);
    expect(regionsFor('lower back')).toEqual(['lowerBack']);
    expect(regionsFor('lats')).toEqual(['lats']);
    expect(regionsFor('core (anti-lateral flexion)')).toEqual(['obliques', 'abs']);
  });
  it('treats the first muscle as the main one', () => {
    const m = muscleMap(['chest', 'triceps', 'front delts']);
    expect(m.get('chest')).toBe('main');
    expect(m.get('triceps')).toBe('also');
  });
});

describe('weekly sets per muscle', () => {
  it('counts main muscles in full and others at half', () => {
    const musclesOf = new Map([['bench', ['chest', 'triceps']]]);
    const m = regionSets([{ itemId: 'bench' }, { itemId: 'bench' }, { itemId: 'unknown' }], musclesOf);
    expect(m.get('chest')).toBe(2);
    expect(m.get('triceps')).toBe(1);
  });
  it('steps volume into the ramp', () => {
    expect([0, 1, 4, 5, 9, 10, 14, 15, 30].map(volumeStep)).toEqual([0, 1, 1, 2, 2, 3, 3, 4, 4]);
  });
});
