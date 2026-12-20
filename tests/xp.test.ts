import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { XP } from '../src/config/game';
import { computeGame, multiplierFor, personalRecords, reachedOn, weeklyPace, type XpEvent } from '../src/game/xp';
import { seed } from './decemberSeed';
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
    // 135 lb x 23 reps = 3,105 lb lifted: 22 XP at 0.7 XP per 100 lb.
    expect(g.total).toBe(3 * XP.setLogged + XP.exerciseCompleted + Math.round(31.05 * XP.per100LbLifted));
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
    expect(g.total).toBe(39 * XP.exerciseCompleted + 5 * XP.sessionCompleted + XP.weekCompleted);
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

describe('lost gains', () => {
  const smith = (week: number, on: string, load: number): NewEvent => ({ kind: 'sets', week, key: `w${week}:la_1`, on: d(on), variant: 'la_1@office', sets: [8, 8, 8].map((r) => ({ load, reps: r })) });

  it('a missed exercise loses its full prescribed weight and costs 1.5x the lifted rate', () => {
    // Week 1 logged 135 x 8 x 3, so week 2's target is 140 x 6 x 3 = 2,520 lb. Week 2 ends untouched.
    const g = computeGame(seed, cal, fold([smith(1, '2026-12-03', 135)]), d('2026-12-14'));
    const lost = g.lost.find((l) => l.key === 'w2:la_1')!;
    expect(lost.lb).toBe(2520);
    expect(g.events.find((e) => e.type === 'lost' && e.ref === 'w2:la_1')!.amount).toBe(Math.round(-25.2 * XP.per100LbLifted * 1.5));
  });

  it('nothing is lost while the week is open, or for excused items', () => {
    expect(computeGame(seed, cal, fold([smith(1, '2026-12-03', 135)]), d('2026-12-10')).lost.find((l) => l.key === 'w2:la_1')).toBeUndefined();
    const excused = computeGame(seed, cal, fold([smith(1, '2026-12-03', 135), { kind: 'excuse', week: 2, key: 'w2:la_1', on: d('2026-12-10'), reason: 'sick' }]), d('2026-12-14'));
    expect(excused.lost.find((l) => l.key === 'w2:la_1')).toBeUndefined();
  });

  it('a skip counts straight away; an exercise never done has no known weight', () => {
    const g = computeGame(seed, cal, fold([smith(1, '2026-12-03', 135), { kind: 'skip', week: 2, key: 'w2:la_1', on: d('2026-12-10'), reason: 'time' }]), d('2026-12-10'));
    expect(g.lost.find((l) => l.key === 'w2:la_1')).toMatchObject({ lb: 2520, on: '2026-12-10' });
    const after = computeGame(seed, cal, fold([smith(1, '2026-12-03', 135)]), d('2026-12-14'));
    expect(after.lost.find((l) => l.key === 'w2:la_2')).toMatchObject({ lb: 0 });
  });

  it('XP never goes below zero', () => {
    expect(computeGame(seed, cal, fold([smith(1, '2026-12-03', 400)]), d('2027-06-01')).total).toBeGreaterThanOrEqual(0);
  });
});

describe('when a god was reached', () => {
  const ev = (on: string, amount: number) => ({ type: 'exercise' as const, amount, base: amount, on: d(on), week: 1, ref: on });
  it('is the first day cumulative XP crossed the threshold', () => {
    const events = [ev('2026-12-03', 300), ev('2026-12-01', 150), ev('2026-12-05', 100)];
    expect(reachedOn(events, 450)).toBe('2026-12-03');
    expect(reachedOn(events, 551)).toBeUndefined();
    expect(reachedOn(events, 0)).toBeUndefined();
  });
});

describe('weekly pace', () => {
  const ev = (week: number, amount: number) => ({ type: 'item', amount, base: amount, on: '2026-12-01', week, ref: 'x' }) as unknown as XpEvent;
  it('averages the four weeks before the current one', () => {
    const events = [ev(1, 100), ev(2, 200), ev(3, 300), ev(4, 400), ev(5, 500), ev(6, 9999)];
    expect(weeklyPace(events)).toBe((200 + 300 + 400 + 500) / 4);
  });
  it('is zero with nothing finished yet', () => {
    expect(weeklyPace([ev(1, 50)])).toBe(0);
    expect(weeklyPace([])).toBe(0);
  });
});
