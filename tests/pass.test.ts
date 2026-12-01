import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';
import { excusedDays, longInjury, pendingThrough, weekSaved } from '../src/week/pass';

const cal = createCalendar(seed);
let n = 0;
const ev = (events: NewEvent[]) => events.map((e) => ({ ...e, id: `s${++n}`, at: ++n }) as PantheonEvent);
const fold = (events: NewEvent[]) => foldEvents(ev(events));
const itemsOf = (id: string) => seed.sessions.find((s) => s.id === id)!.items;

describe('sick and injury pass', () => {
  it('the rest of today covers what is open up to today in this week', () => {
    const items = pendingThrough(seed, cal, fold([]), d('2026-12-02'), d('2026-12-02'));
    expect(new Set(items.map((i) => i.sessionId))).toEqual(new Set(['lower_b', 'upper_b']));
  });

  it('a date range reaches into next week and skips what is already done', () => {
    const state = fold(itemsOf('lower_b').map((i) => ({ kind: 'done', week: 1, key: `w1:${i.id}`, on: d('2026-12-01') })));
    const items = pendingThrough(seed, cal, state, d('2026-12-03'), d('2026-12-08'));
    expect(items.some((i) => i.sessionId === 'lower_b' && i.week === 1)).toBe(false);
    expect(items.some((i) => i.week === 2 && i.sessionId === 'lower_b')).toBe(true);
    expect(items.some((i) => i.week === 2 && i.sessionId === 'upper_b')).toBe(false);
  });

  it('counts excused days, not items', () => {
    const state = fold([
      ...itemsOf('lower_b').map((i): NewEvent => ({ kind: 'excuse', week: 1, key: `w1:${i.id}`, on: d('2026-12-01'), reason: 'sick' })),
      { kind: 'excuse', week: 1, key: 'w1:ub_1a', on: d('2026-12-02'), reason: 'sick' },
    ]);
    expect(excusedDays(seed, cal, state)).toBe(2);
  });

  it('suggests a physio or doctor once injury runs past two weeks', () => {
    const hurt = (week: number, on: string, item: string): NewEvent => ({ kind: 'excuse', week, key: `w${week}:${item}`, on: d(on), reason: 'injury_or_pain' });
    const short = fold([hurt(1, '2026-12-01', 'lb_1'), hurt(2, '2026-12-08', 'lb_1')]);
    expect(longInjury(short, d('2026-12-09'))).toBeUndefined();
    const long = fold([hurt(1, '2026-12-01', 'lb_1'), hurt(2, '2026-12-08', 'lb_1'), hurt(3, '2026-12-15', 'lb_1')]);
    expect(longInjury(long, d('2026-12-16'))).toEqual({ days: 14 });
    expect(longInjury(long, d('2027-01-10'))).toBeUndefined();
    expect(longInjury(fold([hurt(1, '2026-12-01', 'lb_1'), { kind: 'excuse', week: 3, key: 'w3:lb_1', on: d('2026-12-15'), reason: 'sick' }]), d('2026-12-16'))).toBeUndefined();
  });
});

describe('week saved', () => {
  const all = (week: number, on: string): NewEvent[] => seed.sessions.flatMap((s) => s.items.map((i) => ({ kind: 'done' as const, week, key: `w${week}:${i.id}`, on: d(on) })));
  it('a slow start finished at the weekend is a week saved', () => {
    expect(weekSaved(seed, cal, ev(all(2, '2026-12-12')), 2)).toBe(true);
  });
  it('a steady week is not', () => {
    const steady = seed.sessions.flatMap((s) => s.items.map((i): NewEvent => ({ kind: 'done', week: 2, key: `w2:${i.id}`, on: s.id === 'sprints_core' ? d('2026-12-12') : d('2026-12-08') })));
    expect(weekSaved(seed, cal, ev(steady), 2)).toBe(false);
  });
  it('an unfinished week is not', () => {
    expect(weekSaved(seed, cal, ev(all(2, '2026-12-12').slice(1)), 2)).toBe(false);
  });
});
