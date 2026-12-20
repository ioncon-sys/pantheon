import { describe, expect, it } from 'vitest';
import { localDate as d, type LocalDate } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { seed } from './decemberSeed';
import { seed as live } from '../src/seed/load';
import { foldEvents, locationKey, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { homeView, leadSessionId, type Filter, type Narrow } from '../src/week/views';

const cal = createCalendar(seed);
let clock = 0;
const ev = (e: NewEvent): PantheonEvent => ({ ...e, id: `e${++clock}`, at: clock }) as PantheonEvent;

function view(week: number, today: string, events: NewEvent[] = [], filter: Filter = { kind: 'all' }, short = false, narrow: Narrow = {}) {
  const state = foldEvents(events.map(ev));
  return homeView(planWeek(seed, cal, week, (id) => state.locations.get(locationKey(week, id))), state, d(today), filter, short, narrow);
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

describe('items added after the program started', () => {
  const ids = (week: number) => planWeek(seed, cal, week).sessions.flatMap((s) => s.items.map((i) => i.template.id));
  it('the rotation work starts in week 3 and never appears in weeks 1 and 2', () => {
    for (const w of [1, 2]) expect(ids(w)).toHaveLength(38);
    expect(ids(3).filter((i) => !ids(2).includes(i))).toEqual(['lb_6', 'sc_6']);
  });
  it('a finished week 2 stays finished', () => {
    const done = ids(2).map((i): NewEvent => ({ kind: 'done', week: 2, key: `w2:${i}`, on: d('2026-12-12') }));
    expect(view(2, '2026-12-14', done).week).toEqual({ done: 38, total: 38, ratio: 1 });
  });
  it('adds its own minutes on top of the session estimate', () => {
    const lowerB = (w: number, today: string) => view(w, today, [], { kind: 'session', sessionId: 'lower_b' }).minutesLeft;
    expect(lowerB(2, '2026-12-07')).toBe(55);
    expect(lowerB(3, '2026-12-14')).toBeGreaterThan(55);
    expect(lowerB(3, '2026-12-14')).toBeLessThanOrEqual(62);
  });
});

describe('narrowing the week', () => {
  const shown = (v: ReturnType<typeof view>) => v.sections.flatMap((s) => s.sessions).flatMap((s) => [...s.items, ...s.collapsed]);
  const all: Filter = { kind: 'all' };

  it('left only hides done, skipped and excused items, and finished sessions', () => {
    const upperA = seed.sessions.find((s) => s.id === 'upper_a')!.items.map((i): NewEvent => ({ kind: 'done', week: 3, key: `w3:${i.id}`, on: d('2026-12-14') }));
    const events: NewEvent[] = [
      ...upperA,
      { kind: 'done', week: 3, key: 'w3:lb_1', on: d('2026-12-15') },
      { kind: 'skip', week: 3, key: 'w3:lb_2a', on: d('2026-12-15') },
      { kind: 'excuse', week: 3, key: 'w3:lb_2b', on: d('2026-12-15'), reason: 'sick' },
    ];
    const left = view(3, '2026-12-15', events, all, false, { leftOnly: true });
    expect(shown(left)).toHaveLength(40 - upperA.length - 3);
    expect(left.sections.flatMap((s) => s.sessions).some((s) => s.plan.template.id === 'upper_a')).toBe(false);
    expect(left.week).toEqual(view(3, '2026-12-15', events).week);
    expect(left.minutesLeft).toBe(view(3, '2026-12-15', events).minutesLeft);
    expect(left.sections.flatMap((s) => s.sessions).find((s) => s.plan.template.id === 'lower_b')!.doneCount).toBe(1);
  });

  it('upper, lower and core split the week with nothing lost or doubled', () => {
    const parts = (['upper', 'lower', 'core'] as const).map((area) => shown(view(3, '2026-12-14', [], all, false, { area })).map((v) => v.plan.template.id));
    expect(parts.flat()).toHaveLength(40);
    expect(new Set(parts.flat()).size).toBe(40);
    expect(parts[2]).toEqual(expect.arrayContaining(['lb_6', 'la_7', 'sc_6']));
  });

  it('a fully done week has nothing left', () => {
    const done = seed.sessions.flatMap((s) => s.items.map((i): NewEvent => ({ kind: 'done', week: 3, key: `w3:${i.id}`, on: d('2026-12-15') })));
    expect(view(3, '2026-12-15', done, all, false, { leftOnly: true }).sections).toEqual([]);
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

describe('the live calendar: week 1 from Fri 1 Jan to Sun 10 Jan 2027', () => {
  const year = createCalendar(live);
  const liveView = (today: string, events: NewEvent[] = []) => {
    const state = foldEvents(events.map(ev));
    return homeView(planWeek(live, year, 1, (id) => state.locations.get(locationKey(1, id))), state, d(today), { kind: 'all' }, false, {});
  };

  it('on day 1 nothing is due yet: all five sessions are coming up, from Mon 4 Jan', () => {
    const v = liveView('2027-01-01');
    expect(sectionsOf(v)).toEqual({ upcoming: ['upper_a', 'lower_b', 'upper_b', 'lower_a', 'sprints_core'] });
    expect(v.weekEnded).toBe(false);
  });

  it('case 2: on Wed 6 Jan an untouched Lower B is one day overdue; on Mon 11 Jan it is missed', () => {
    const wed = liveView('2027-01-06');
    expect(sectionsOf(wed).overdue).toEqual(['upper_a', 'lower_b']);
    expect(wed.sections[0]!.sessions.find((s) => s.plan.template.id === 'lower_b')!.daysLate).toBe(1);
    const monday = liveView('2027-01-11');
    expect(monday.weekEnded).toBe(true);
    expect(item(monday, 'w1:lb_2a').timing).toEqual({ kind: 'missed' });
  });

  it('case 3: done on Thu 7 Jan for Tue 5 Jan is late-done and keeps both dates; done on Sat 2 Jan is simply done', () => {
    const late = item(liveView('2027-01-07', [{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2027-01-07') }]), 'w1:lb_1');
    expect(late.plan.scheduledDate).toBe('2027-01-05');
    expect(late.record.completedOn).toBe('2027-01-07');
    expect(late.timing).toEqual({ kind: 'done', daysLate: 2 });
    const early = item(liveView('2027-01-02', [{ kind: 'done', week: 1, key: 'w1:lb_1', on: d('2027-01-02') }]), 'w1:lb_1');
    expect(early.timing).toEqual({ kind: 'done', daysLate: 0 });
  });
});

describe('the one main Start button', () => {
  const done = (key: string, on: string): NewEvent => ({ kind: 'done', week: 1, key, on: d(on) });

  it("belongs to today's session, ahead of overdue ones that sit folded shut", () => {
    // Wednesday of week 1: Monday's and Tuesday's sessions are overdue, Wednesday's is today.
    const v = view(1, '2026-12-03');
    expect(v.sections[0]!.id).toBe('overdue');
    expect(leadSessionId(v)).toBe(v.sections.find((x) => x.id === 'today')!.sessions[0]!.plan.template.id);
  });

  it('falls to the first open session in the order shown when today has none', () => {
    const v = view(1, '2026-12-03');
    const rest = { sections: v.sections.filter((x) => x.id !== 'today') };
    expect(leadSessionId(rest)).toBe(rest.sections[0]!.sessions[0]!.plan.template.id);
  });

  it('moves to a session that has been started', () => {
    const fresh = view(1, '2026-12-03');
    const late = fresh.sections[0]!.sessions[0]!;
    const started = view(1, '2026-12-03', [done(late.items[0]!.plan.key, '2026-12-03')]);
    expect(leadSessionId(started)).toBe(late.plan.template.id);
  });

  it('is nobody once the week has no open session', () => {
    expect(leadSessionId({ sections: [] })).toBeUndefined();
  });
});
