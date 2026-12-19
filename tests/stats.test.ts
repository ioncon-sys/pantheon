import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { badges, liftedLike } from '../src/game/badges';
import { lifetime, loggedSets, sprintTimes } from '../src/game/stats';
import { sprintSummary } from '../src/week/sprintLog';
import { computeGame } from '../src/game/xp';
import { seed } from './decemberSeed';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `s${++n}`, at: ++n }) as PantheonEvent));

describe('lifetime stats and badges', () => {
  const events: NewEvent[] = [
    { kind: 'sets', week: 1, key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 135, reps: 8 }, { load: 135, reps: 8 }] },
    { kind: 'sets', week: 1, key: 'w1:ua_2b', on: d('2026-12-04'), variant: 'ua_2b@home', sets: [{ load: 30, reps: 10 }] },
    { kind: 'sets', week: 1, key: 'w1:ua_1b', on: d('2026-12-04'), variant: 'ua_1b@home', sets: [{ reps: 10 }] },
    { kind: 'sets', week: 2, key: 'w2:la_1', on: d('2026-12-10'), variant: 'la_1@office', sets: [{ load: 140, reps: 6 }] },
  ];
  const state = fold(events);
  const sets = loggedSets(seed, state);
  const game = computeGame(seed, cal, state, d('2026-12-10'));

  it('tonnage is load x reps, both sides counted, bodyweight adds nothing', () => {
    // 135x8x2 + 30x10x2 (per side) + 0 + 140x6
    expect(lifetime(sets, game)).toMatchObject({ tonnage: 2160 + 600 + 840, reps: 42, sets: 5, prs: 1 });
  });

  it('badges carry the date they were earned', () => {
    const b = badges(sets, game);
    expect(b.find((x) => x.id === 'pullups-10')?.earnedOn).toBe('2026-12-04');
    expect(b.find((x) => x.id === 'pr-la_1')?.earnedOn).toBe('2026-12-10');
    expect(b.find((x) => x.id === 'tonnage-10000')?.earnedOn).toBeUndefined();
    expect(b.find((x) => x.id === 'first-week')?.earnedOn).toBeUndefined();
  });

  it('a perfect calibration-style tonnage run crosses milestones in order', () => {
    const big = fold(Array.from({ length: 12 }, (_, i): NewEvent => ({ kind: 'sets', week: i + 1, key: `w${i + 1}:la_1`, on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 1000, reps: 10 }] })));
    const b = badges(loggedSets(seed, big), computeGame(seed, cal, big, d('2027-03-01')));
    expect(b.filter((x) => x.id.startsWith('tonnage') && x.earnedOn).map((x) => x.id)).toEqual(['tonnage-10000', 'tonnage-50000', 'tonnage-100000']);
  });
});

describe('sprint time', () => {
  it('the sub-30-second badge comes from the logged block time', () => {
    const st = fold([
      { kind: 'sets', week: 1, key: 'w1:sc_1', on: d('2026-12-05'), variant: 'sc_1@home', sets: [{ reps: 6, distance_m: 40, time_sec: 38.5 }] },
      { kind: 'sets', week: 2, key: 'w2:sc_1', on: d('2026-12-12'), variant: 'sc_1@home', sets: [{ reps: 6, distance_m: 40, time_sec: 29.5 }] },
    ]);
    const b = badges(loggedSets(seed, st), computeGame(seed, cal, st, d('2026-12-13')), sprintTimes(st));
    expect(b.find((x) => x.id === 'sprint-sub-30')?.earnedOn).toBe('2026-12-12');
  });

  it('per-run times add up to the block time, and a run with no time leaves the block untimed', () => {
    const run = (time_sec?: number) => ({ reps: 1, distance_m: 40, seconds: 90, time_sec });
    const st = fold([
      { kind: 'sets', week: 1, key: 'w1:sc_1', on: d('2026-12-05'), variant: 'sc_1@home', sets: [run(5), run(5.2), run(4.9), run(5), run(5.1), run(4.6)] },
      { kind: 'sets', week: 2, key: 'w2:sc_1', on: d('2026-12-12'), variant: 'sc_1@home', sets: [run(5), run()] },
    ]);
    expect(sprintTimes(st)).toEqual([{ on: '2026-12-05', sec: 29.8 }]);
    expect(sprintSummary([run(5), run()])).toMatchObject({ runs: 2, times: [5], total: undefined, rest: 90 });
    expect(sprintSummary([{ reps: 6, distance_m: 40, time_sec: 38.5 }])).toMatchObject({ runs: 6, times: [], total: 38.5 });
  });
});

describe('lifetime comparison', () => {
  it('names the biggest milestone passed', () => {
    expect(liftedLike(9_999)).toBeUndefined();
    expect(liftedLike(12_000)).toBe('More than two pickup trucks');
    expect(liftedLike(509_305)).toBe('More than a blue whale');
  });
});

describe('badge progress', () => {
  it('reports how far along an unearned tonnage badge is', () => {
    const game = { events: [], total: 0, weeks: [], streak: 0, longestStreak: 0, prs: [], lost: [] } as unknown as Parameters<typeof badges>[1];
    const sets = [{ on: '2026-12-02', at: 1, variant: 'x@home', itemId: 'x', exercise: 'X', load: 100, reps: 25, tonnage: 2500 }] as unknown as Parameters<typeof badges>[0];
    const b = badges(sets, game).find((x) => x.id === 'tonnage-10000')!;
    expect(b.earnedOn).toBeUndefined();
    expect(b.progress).toBe(0.25);
  });
});
