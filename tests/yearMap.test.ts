import { describe, expect, it } from 'vitest';
import { createCalendar } from '../src/date/program';
import { seed } from '../src/seed/load';
import { sprintBlockFor, yearMap } from '../src/program/yearMap';

const blocks = seed.sessions.find((s) => s.id === 'sprints_core')!.items.find((i) => i.id === 'sc_1')!.blocks!;
const map = yearMap(createCalendar(seed), blocks);

describe('year map', () => {
  it('runs from week 1 to the review week (53, holding Wed 1 Dec 2027)', () => {
    expect(map).toHaveLength(53);
    expect(map[0]).toMatchObject({ number: 1, start: '2026-12-01' });
    expect(map.at(-1)).toMatchObject({ number: 53, monday: '2027-11-29', isReviewWeek: true });
    expect(map.filter((w) => w.isReviewWeek)).toHaveLength(1);
  });

  it('has eight deload weeks, every sixth', () => {
    expect(map.filter((w) => w.isDeload).map((w) => w.number)).toEqual([6, 12, 18, 24, 30, 36, 42, 48]);
  });

  it('picks the sprint block by week', () => {
    expect([1, 2, 3, 4, 5, 40].map((w) => sprintBlockFor(blocks, w)?.weeks)).toEqual(['1-2', '1-2', '3-4', '3-4', '5+', '5+']);
  });
});
