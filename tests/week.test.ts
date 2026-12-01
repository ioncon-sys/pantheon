import { describe, expect, it } from 'vitest';
import { localDate as d, type LocalDate } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { seed } from '../src/seed/load';
import { foldEvents, locationKey, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { homeView, type Filter } from '../src/week/views';

const cal = createCalendar(seed);
let clock = 0;
const ev = (e: NewEvent): PantheonEvent => ({ ...e, id: `e${++clock}`, at: clock }) as PantheonEvent;

function view(week: number, today: string, events: NewEvent[] = [], filter: Filter = { kind: 'all' }, short = false) {
  const state = foldEvents(events.map(ev));
  return homeView(planWeek(seed, cal, week, (id) => state.locations.get(locationKey(week, id))), state, d(today), filter, short);
}
const sectionsOf = (v: ReturnType<typeof view>) =>
  Object.fromEntries(v.sections.map((s) => [s.id, s.sessions.map((x) => x.plan.template.id)]));
const item = (v: ReturnType<typeof view>, key: string) =>
  v.sections.flatMap((s) => s.sessions).flatMap((s) => [...s.items, ...s.collapsed]).find((i) => i.plan.key === key)!;

describe('weekly generation', () => {
  it('generates all five sessions and 38 items, ordered by scheduled date', () => {
    const plan = planWeek(seed, cal, 1);
    expect(plan.sessions.map((s) => [s.template.id, s.scheduledDate])).toEqual([
      ['lower_b', '2026-12-01'],
      ['upper_b', '2026-12-02'],
      ['lower_a', '2026-12-03'],
      ['upper_a', '2026-12-04'],
      ['sprints_core', '2026-12-05'],
    ]);
    expect(plan.sessions.flatMap((s) => s.items)).toHaveLength(38);
  });

  it('uses the location variant chosen for the session', () => {
    const plan = planWeek(seed, cal, 2, (id) => (id === 'lower_a' ? 'home' : undefined));
    const la = plan.sessions.find((s) => s.template.id === 'lower_a')!;
    expect(la.location).toBe('home');
    expect(la.items[0]!.rx).toMatchObject({ exercise: expect.stringMatching(/goblet/), reps_min: 8, reps_max: 12 });
  });
});

describe('home view', () => {
  it('on day 1 Lower B is today and everything else is coming up', () => {
    expect(sectionsOf(view(1, '2026-12-01'))).toEqual({ today: ['lower_b'], upcoming: ['upper_b', 'lower_a', 'upper_a', 'sprints_core'] });
  });

  it('on Wed 2 Dec an untouched Lower B is overdue by one day and pinned first', () => {
    const v = view(1, '2026-12-02');
    expect(sectionsOf(v)).toEqual({ overdue: ['lower_b'], today: ['upper_b'], upcoming: ['lower_a', 'upper_a', 'sprints_core'] });
    expect(v.sections[0]!.sessions[0]!.daysLate).toBe(1);
  });

  it('on Mon 7 Dec, looking back at week 1, unchecked items are missed', () => {
    const v = view(1, '2026-12-07', [{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') }]);
    expect(v.weekEnded).toBe(true);
    expect(item(v, 'w1:lb_1').timing).toEqual({ kind: 'done', daysLate: 0 });
    expect(item(v, 'w1:lb_2a').timing).toEqual({ kind: 'missed' });
    expect(sectionsOf(v)).toEqual({ missed: ['lower_b', 'upper_b', 'lower_a', 'upper_a', 'sprints_core'] });
  });

  it('a late check keeps the scheduled date and records the real one', () => {
    const v = view(1, '2026-12-03', [{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-03') }]);
    const lb1 = item(v, 'w1:lb_1');
    expect(lb1.plan.scheduledDate).toBe('2026-12-01');
    expect(lb1.record.completedOn).toBe('2026-12-03');
    expect(lb1.timing).toEqual({ kind: 'done', daysLate: 2 });
  });

  it('a session with every item resolved moves to done; skipped items are not overdue', () => {
    const lbItems = seed.sessions.find((s) => s.id === 'lower_b')!.items;
    const events: NewEvent[] = lbItems.map((i, n) =>
      n === 0
        ? { kind: 'skip', week: 1, key: `w1:${i.id}`, on: d('2026-12-01'), reason: 'time' }
        : { kind: 'done', week: 1, key: `w1:${i.id}`, on: d('2026-12-01') },
    );
    expect(sectionsOf(view(1, '2026-12-02', events)).done).toEqual(['lower_b']);
  });

  it('un-checking returns an item to pending', () => {
    const v = view(1, '2026-12-02', [
      { kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') },
      { kind: 'reset', week: 1, key: 'w1:lb_1', on: d('2026-12-02') },
    ]);
    expect(item(v, 'w1:lb_1').timing).toEqual({ kind: 'overdue', daysLate: 1 });
  });

  it('filters: Today shows today plus overdue; a session chip shows only that session', () => {
    expect(sectionsOf(view(1, '2026-12-03', [], { kind: 'today' }))).toEqual({ overdue: ['lower_b', 'upper_b'], today: ['lower_a'] });
    expect(sectionsOf(view(1, '2026-12-03', [], { kind: 'session', sessionId: 'upper_a' }))).toEqual({ upcoming: ['upper_a'] });
  });

  it('Today on a rest day with nothing overdue is empty', () => {
    const allDone = seed.sessions.flatMap((s) => s.items.map((i) => ({ kind: 'done' as const, week: 2, key: `w2:${i.id}`, on: d('2026-12-07') })));
    expect(view(2, '2026-12-11', allDone, { kind: 'today' }).sections).toEqual([]);
  });

  it('completion excludes excused items from the total', () => {
    const v = view(1, '2026-12-01', [
      { kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') },
      { kind: 'excuse', week: 1, key: 'w1:lb_2a', on: d('2026-12-01'), reason: 'injury_or_pain' },
    ]);
    expect(v.week).toMatchObject({ done: 1, total: 37 });
  });

  it('case 7: short-on-time shows only priority 1 items and lowers the minutes left', () => {
    const full = view(1, '2026-12-01');
    const short = view(1, '2026-12-01', [], { kind: 'all' }, true);
    const items = short.sections.flatMap((s) => s.sessions).flatMap((s) => s.items);
    expect(items.every((i) => i.plan.template.priority === 1)).toBe(true);
    expect(items.length).toBeGreaterThan(0);
    const collapsed = short.sections.flatMap((s) => s.sessions).flatMap((s) => s.collapsed);
    expect(items.length + collapsed.length).toBe(38);
    expect(short.minutesLeft).toBeLessThan(full.minutesLeft);
    expect(full.minutesLeft).toBe(seed.sessions.reduce((sum, s) => sum + s.est_minutes, 0));
  });

  it('minutes left fall as items are checked', () => {
    const before = view(1, '2026-12-01', [], { kind: 'session', sessionId: 'lower_b' });
    const after = view(1, '2026-12-01', [{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') }], { kind: 'session', sessionId: 'lower_b' });
    expect(before.minutesLeft).toBe(55);
    expect(after.minutesLeft).toBeLessThan(55);
  });

  it('the latest event wins regardless of insertion order', () => {
    const events: PantheonEvent[] = [
      { id: 'b', at: 20, kind: 'reset', week: 1, key: 'w1:lb_1', on: d('2026-12-01') as LocalDate },
      { id: 'a', at: 10, kind: 'done', week: 1, key: 'w1:lb_1', on: d('2026-12-01') },
    ];
    expect(foldEvents(events).items.has('w1:lb_1')).toBe(false);
  });
});

describe('deload estimate', () => {
  it('a deload week takes noticeably less time', () => {
    const normal = view(5, '2027-01-02').minutesLeft;
    const deload = view(6, '2027-01-04').minutesLeft;
    expect(deload).toBeLessThan(normal * 0.75);
  });
});
