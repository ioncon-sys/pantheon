import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { exerciseSeries, sessionTrend, weeklyCompletion, weeklyTonnage } from '../src/game/progress';
import { loggedSets } from '../src/game/stats';
import { seed } from '../src/seed/load';
import { niceTicks, tightTicks } from '../src/ui/charts/useWidth';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `p${++n}`, at: ++n }) as PantheonEvent));
const state = fold([
  { kind: 'sets', week: 1, key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 135, reps: 8 }, { load: 135, reps: 7 }] },
  { kind: 'sets', week: 3, key: 'w3:la_1', on: d('2026-12-17'), variant: 'la_1@office', sets: [{ load: 140, reps: 8 }] },
]);

describe('progress data', () => {
  it('weekly tonnage is zero-filled up to the current week', () => {
    expect(weeklyTonnage(loggedSets(seed, state), cal, 3)).toEqual([{ week: 1, value: 2025 }, { week: 2, value: 0 }, { week: 3, value: 1120 }]);
  });

  it('weekly completion per week', () => {
    const c = weeklyCompletion(seed, cal, state, d('2026-12-17'), 3);
    expect(c.map((x) => Math.round(x.value * 38))).toEqual([1, 0, 1]);
  });

  it('exercise series: top load and best e1RM per session', () => {
    const s = exerciseSeries(state, 'la_1@office', cal);
    expect(s.dates).toEqual(['2026-12-03', '2026-12-17']);
    expect(s.load).toEqual([135, 140]);
    expect(s.e1rm[0]).toBeCloseTo(171);
  });

  it('axis ticks land on clean numbers at or above the max', () => {
    expect(niceTicks(2025)).toEqual([0, 1250, 2500]);
    expect(niceTicks(1)).toEqual([0, 0.5, 1]);
    expect(niceTicks(171)).toEqual([0, 100, 200]);
    expect(niceTicks(0)).toEqual([0, 1]);
    expect(tightTicks(160.9, 164.8)).toEqual([158, 162, 166]);
    expect(tightTicks(165, 165)).toEqual([164, 166, 168]);
  });
});

describe('session trend', () => {
  it('uses the estimated max for loaded lifts', () => {
    const t = sessionTrend([{ sets: [{ load: 30, reps: 10 }, { load: 30, reps: 8 }] }, { sets: [{ load: 30, reps: 12 }] }], 'load');
    expect(t.values).toEqual([40, 42]);
    expect(t.label).toBe('Estimated max');
  });
  it('uses the best set for bodyweight moves', () => {
    expect(sessionTrend([{ sets: [{ reps: 8 }, { reps: 10 }] }], 'reps').values).toEqual([10]);
  });
  it('compares bodyweight sessions only at the latest added load', () => {
    const t = sessionTrend([{ sets: [{ reps: 10 }] }, { sets: [{ load: 2.5, reps: 6 }] }, { sets: [{ load: 2.5, reps: 8 }] }], 'reps');
    expect(t.values).toEqual([6, 8]);
    expect(t.kept).toEqual([1, 2]);
    expect(t.label).toBe('Best set at +2.5 lb');
  });
});
