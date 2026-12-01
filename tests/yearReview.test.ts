import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { checkInSeries } from '../src/game/checkins';
import { loggedSets } from '../src/game/stats';
import { computeGame } from '../src/game/xp';
import { summarizeYear } from '../src/game/yearReview';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `y${++n}`, at: ++n }) as PantheonEvent));

describe('check-ins', () => {
  it('7-day moving average over the check-ins in the window', () => {
    const s = checkInSeries(fold([
      { kind: 'checkin', week: 1, on: d('2026-12-01'), bodyweight_lb: 165 },
      { kind: 'checkin', week: 1, on: d('2026-12-03'), bodyweight_lb: 163 },
      { kind: 'checkin', week: 2, on: d('2026-12-10'), bodyweight_lb: 162 },
    ]));
    expect(s.map((p) => p.avg7)).toEqual([165, 164, 162]);
  });

  it('a second entry on the same day replaces the first', () => {
    const s = checkInSeries(fold([
      { kind: 'checkin', week: 1, on: d('2026-12-06'), bodyweight_lb: 170 },
      { kind: 'checkin', week: 1, on: d('2026-12-06'), bodyweight_lb: 164 },
    ]));
    expect(s).toEqual([{ on: '2026-12-06', lb: 164, avg7: 164 }]);
  });
});

describe('year summary', () => {
  const events: NewEvent[] = [
    { kind: 'sets', week: 1, key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 100, reps: 8 }] },
    { kind: 'sets', week: 2, key: 'w2:la_1', on: d('2026-12-10'), variant: 'la_1@office', sets: [{ load: 120, reps: 8 }] },
    { kind: 'sets', week: 1, key: 'w1:ua_1a', on: d('2026-12-04'), variant: 'ua_1a@home', sets: [{ load: 40, reps: 8 }] },
    { kind: 'sets', week: 2, key: 'w2:ua_1a', on: d('2026-12-07'), variant: 'ua_1a@home', sets: [{ load: 40, reps: 10 }] },
    { kind: 'checkin', week: 2, on: d('2026-12-13'), bodyweight_lb: 161.5 },
    { kind: 'sets', week: 1, key: 'w1:sc_4', on: d('2026-12-05'), variant: 'sc_4@home', sets: [{ load: 20, reps: 9, distance_m: 30 }] },
    { kind: 'sets', week: 2, key: 'w2:sc_4', on: d('2026-12-12'), variant: 'sc_4@home', sets: [{ load: 40, reps: 9, distance_m: 30 }] },
  ];
  const state = fold(events);
  const sum = summarizeYear(seed, cal, state, computeGame(seed, cal, state, d('2026-12-14')), loggedSets(seed, state), d('2026-12-14'));

  it('ranks improvements by estimated 1RM gain, leaving out carries and holds', () => {
    expect(sum.improvements.map((i) => i.variant)).toEqual(['la_1@office', 'ua_1a@home']);
    expect(sum.improvements[0]!.gain).toBeCloseTo(0.2);
  });

  it('carries the latest working loads forward as year-two baselines', () => {
    expect(sum.carryForward).toEqual([
      { variant: 'ua_1a@home', name: 'Flat DB bench press · Home', load: 40, reps: 10 },
      { variant: 'la_1@office', name: 'Smith squat · Office', load: 120, reps: 8 },
      { variant: 'sc_4@home', name: 'Suitcase carry · Home', load: 40, reps: 9 },
    ]);
  });

  it('compares start body weight from the program with the latest average', () => {
    expect(sum.bodyweight).toEqual({ start: 165, end: 161.5, checkIns: 1 });
  });

  it('counts only weeks that have ended', () => {
    expect(sum.weeksEnded).toBe(2);
    expect(sum.weeksComplete).toBe(0);
  });
});
