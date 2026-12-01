import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';
import { habitsOn, habitStreak } from '../src/week/habits';

let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `h${++n}`, at: ++n }) as PantheonEvent));
const both = (on: string): NewEvent[] => ['mobility_morning', 'mobility_evening'].map((habitId) => ({ kind: 'habit', week: 1, on: d(on), habitId, done: true }));

describe('habits', () => {
  it('mobility is daily; the walk shows on rest days only', () => {
    expect(habitsOn(seed, d('2026-12-01')).map((h) => h.id)).toEqual(['mobility_morning', 'mobility_evening']);
    expect(habitsOn(seed, d('2026-12-04')).map((h) => h.id)).toEqual(['mobility_morning', 'mobility_evening', 'walk']);
    expect(habitsOn(seed, d('2026-12-06')).map((h) => h.id)).toContain('walk');
  });

  it('streak counts days with both mobility habits; the optional walk never breaks it', () => {
    const state = fold([...both('2026-12-01'), ...both('2026-12-02'), ...both('2026-12-03'), ...both('2026-12-04')]);
    expect(habitStreak(seed, state, d('2026-12-04'), d('2026-12-01'))).toBe(4);
    // Friday not done yet: still 4 through Thursday... and an unfinished today does not break it.
    expect(habitStreak(seed, state, d('2026-12-05'), d('2026-12-01'))).toBe(4);
    expect(habitStreak(seed, state, d('2026-12-06'), d('2026-12-01'))).toBe(0);
  });
});
