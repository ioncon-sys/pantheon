import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { XP } from '../src/config/game';
import { computeGame, multiplierFor, personalRecords } from '../src/game/xp';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';
import type { LoggedSession } from '../src/engine/progression';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `x${++n}`, at: ++n }) as PantheonEvent));
const allItems = seed.sessions.flatMap((s) => s.items.map((i) => ({ sessionId: s.id, id: i.id })));
const doneWeek = (week: number, on: string): NewEvent[] => allItems.map((i) => ({ kind: 'done', week, key: `w${week}:${i.id}`, on: d(on) }));

describe('XP', () => {
  it('a logged exercise earns 10 per set plus 15', () => {
    const g = computeGame(seed, cal, fold([{ kind: 'sets', week: 1, key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 135, reps: 8 }, { load: 135, reps: 8 }, { load: 135, reps: 7 }] }]), d('2026-12-03'));
    expect(g.total).toBe(3 * XP.setLogged + XP.exerciseCompleted);
  });

  it('un-checking removes the XP (M3 acceptance)', () => {
    const on = d('2026-12-03');
    const before = computeGame(seed, cal, fold([{ kind: 'done', week: 1, key: 'w1:la_1', on }]), on).total;
    const after = computeGame(seed, cal, fold([{ kind: 'done', week: 1, key: 'w1:la_1', on }, { kind: 'reset', week: 1, key: 'w1:la_1', on }]), on).total;
    expect(before).toBe(XP.exerciseCompleted);
    expect(after).toBe(0);
  });

  it('a whole session earns +100 and a whole week +250', () => {
    const g = computeGame(seed, cal, fold(doneWeek(1, '2026-12-05')), d('2026-12-06'));
    const by = (t: string) => g.events.filter((e) => e.type === t).length;
    expect(by('session')).toBe(5);
    expect(by('week')).toBe(1);
    expect(g.total).toBe(38 * XP.exerciseCompleted + 5 * XP.sessionCompleted + XP.weekCompleted);
  });

  it('late completion earns the same XP', () => {
    const onTime = computeGame(seed, cal, fold([{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') }]), d('2026-12-06')).total;
    const late = computeGame(seed, cal, fold([{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-05') }]), d('2026-12-06')).total;
    expect(late).toBe(onTime);
  });

  it('habits earn 10 each and can be unticked', () => {
    const g = computeGame(seed, cal, fold([
      { kind: 'habit', week: 1, on: d('2026-12-01'), habitId: 'mobility_morning', done: true },
      { kind: 'habit', week: 1, on: d('2026-12-01'), habitId: 'mobility_evening', done: true },
      { kind: 'habit', week: 1, on: d('2026-12-01'), habitId: 'mobility_evening', done: false },
    ]), d('2026-12-01'));
    expect(g.total).toBe(XP.habitCompleted);
  });
});

describe('streaks', () => {
  it('counts complete weeks, pauses on excused weeks, resets on a missed week', () => {
    const excuseWeek2: NewEvent[] = doneWeek(2, '2026-12-12').map((e, i) => (i === 0 ? { kind: 'excuse', week: 2, key: (e as { key: string }).key, on: d('2026-12-07'), reason: 'sick' } : e));
    const g = computeGame(seed, cal, fold([...doneWeek(1, '2026-12-05'), ...excuseWeek2, ...doneWeek(3, '2026-12-19')]), d('2026-12-28'));
    expect(g.weeks.map((w) => w.outcome)).toEqual(['complete', 'paused', 'complete', 'broken', 'open']);
    expect(g.weeks.map((w) => w.streakBefore)).toEqual([0, 1, 1, 2, 0]);
    expect(g.longestStreak).toBe(2);
    expect(g.streak).toBe(0);
  });

  it('the multiplier steps at 3, 8 and 16 weeks', () => {
    expect([0, 2, 3, 7, 8, 15, 16, 40].map(multiplierFor)).toEqual([1, 1, 1.1, 1.1, 1.25, 1.25, 1.5, 1.5]);
  });
});

describe('personal records', () => {
  const s = (week: number, sets: LoggedSession['sets']): LoggedSession => ({ on: d('2026-12-01'), at: week, week, isDeload: false, sets });
  it('the first session is a baseline; heavier, more reps or higher e1RM are PRs', () => {
    const h = [
      s(1, [{ load: 135, reps: 8 }]),
      s(2, [{ load: 135, reps: 8 }]), // same: no PR
      s(3, [{ load: 140, reps: 6 }]), // heavier: PR
      s(4, [{ load: 135, reps: 9 }]), // more reps at 135: PR
      s(5, [{ load: 130, reps: 9 }]), // lighter, same reps: no PR
    ];
    expect(personalRecords(h).map((x) => x.week)).toEqual([3, 4]);
  });
});
