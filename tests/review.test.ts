import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { loggedSets } from '../src/game/stats';
import { computeGame } from '../src/game/xp';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';
import { insight, reviewWeek } from '../src/week/review';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `r${++n}`, at: ++n }) as PantheonEvent));
const review = (events: NewEvent[], week: number, today: string) => {
  const state = fold(events);
  return reviewWeek(seed, cal, state, computeGame(seed, cal, state, d(today)), loggedSets(seed, state), week, d(today));
};
const items = (sessionId: string) => seed.sessions.find((s) => s.id === sessionId)!.items;
const doneSession = (week: number, sessionId: string, on: string): NewEvent[] => items(sessionId).map((i) => ({ kind: 'done', week, key: `w${week}:${i.id}`, on: d(on) }));

describe('weekly review', () => {
  it('lists missed items, names the session and offers a way forward', () => {
    const r = review([...doneSession(1, 'lower_b', '2026-12-01'), ...doneSession(1, 'upper_b', '2026-12-02')], 1, '2026-12-07');
    expect(r.missed).toHaveLength(38 - 16);
    expect(r.outcome).toBe('broken');
    expect(r.insight).toMatch(/22 items left undone, mostly in/);
    expect(r.next).toMatchObject({ week: 2, isDeload: false, sprints: '6 × 40 m' });
  });

  it('notes a late session without penalty', () => {
    const all = seed.sessions.flatMap((s) => doneSession(1, s.id, s.id === 'lower_a' ? '2026-12-05' : '2026-12-05'));
    const r = review(all, 1, '2026-12-07');
    expect(r.outcome).toBe('complete');
    expect(r.late.find((l) => l.session === 'Lower A')).toEqual({ session: 'Lower A', days: 2 });
    expect(r.insight).toBe('Every item done. Streak: 1 week.');
  });

  it('previews the deload before week 6', () => {
    expect(review([], 5, '2027-01-04').next).toMatchObject({ week: 6, isDeload: true, sprints: '3-4 × 60-80 m' });
  });

  it('XP and tonnage are counted for the week only', () => {
    const r = review([{ kind: 'sets', week: 1, key: 'w1:la_1', on: d('2026-12-03'), variant: 'la_1@office', sets: [{ load: 100, reps: 10 }] }], 1, '2026-12-07');
    expect(r.tonnage).toBe(1000);
    expect(r.xp).toBe(25 + 10); // set 10 + exercise 15 + 1,000 lb lifted 10
  });
});

describe('insight when nothing was done', () => {
  it('says so plainly instead of naming a session', () => {
    expect(insight({ late: [], missed: [{ session: 'Upper A' }, { session: 'Upper B' }], skipped: [], prs: 0, outcome: 'broken', streak: 0, nextDeload: false, done: 0 })).toMatch(/^Nothing logged this week/);
  });
});
