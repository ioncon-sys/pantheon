import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { seed } from '../src/seed/load';
import { foldEvents, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { formatRx } from '../src/week/rx';
import { backToBackWarnings, recoveryWarnings } from '../src/week/warnings';

const cal = createCalendar(seed);
const find = (week: number, id: string, loc?: 'home' | 'office') =>
  planWeek(seed, cal, week, () => loc).sessions.flatMap((s) => s.items).find((i) => i.template.id === id)!;

describe('prescription text', () => {
  it('formats lifts, per-side work, timed and distance items', () => {
    expect(formatRx(find(1, 'ua_1a'), false)).toBe('4 × 6–10 · 1–3 left in the tank');
    expect(formatRx(find(1, 'ua_2b'), false)).toBe('3 × 8–12 each side · 1–3 left in the tank');
    expect(formatRx(find(1, 'sc_3'), false)).toBe('3 × 30–45 s');
    expect(formatRx(find(1, 'sc_4'), false)).toBe('3 × 30 m each side');
    expect(formatRx(find(1, 'la_7'), false)).toBe('3 × 10 each side · 2–3 left in the tank');
  });

  it('follows the location variant', () => {
    expect(formatRx(find(1, 'la_1', 'home'), false)).toBe('3 × 8–12 · 1–3 left in the tank');
    expect(formatRx(find(1, 'la_3a', 'home'), false)).toBe('2 × 12–15 each side · 0–2 left in the tank');
  });

  it('picks the sprint block for the week', () => {
    expect(formatRx(find(1, 'sc_1'), false)).toBe('6 × 40 m · 80–85%');
    expect(formatRx(find(3, 'sc_1'), false)).toBe('6–8 × 60 m · about 90%');
    expect(formatRx(find(9, 'sc_1'), false)).toBe('6–8 × 60–80 m · near max');
  });

  it('halves sets and sprint reps on deload weeks, rounding up', () => {
    expect(formatRx(find(6, 'ua_1a'), true)).toBe('2 × 6–10 · 1–3 left in the tank');
    expect(formatRx(find(6, 'lb_1'), true)).toBe('2 × 6–10 · 1–3 left in the tank');
    expect(formatRx(find(6, 'sc_1'), true)).toBe('3–4 × 60–80 m · near max');
  });
});

describe('recovery warnings', () => {
  let n = 0;
  const state = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `x${++n}`, at: n }) as PantheonEvent));
  const lowerB = seed.sessions.find((s) => s.id === 'lower_b')!.items;
  const doneOn = (on: string): NewEvent[] => lowerB.map((i) => ({ kind: 'done', week: 1, key: `w1:${i.id}`, on: d(on) }));

  it('stays quiet on the normal schedule (Tue to Sat is 96 hours)', () => {
    expect(recoveryWarnings(planWeek(seed, cal, 1), state([]), d('2026-12-01'))).toEqual([]);
  });

  it('warns when Lower B slips to Thursday before Saturday sprints', () => {
    const w = recoveryWarnings(planWeek(seed, cal, 1), state(doneOn('2026-12-03')), d('2026-12-03'));
    expect(w).toEqual([{ kind: 'recovery', first: 'Lower B', then: 'Sprints + Core', hours: 48, minHours: 72 }]);
  });

  it('warns when an overdue Lower B would land late in the week', () => {
    expect(recoveryWarnings(planWeek(seed, cal, 1), state([]), d('2026-12-04'))).toHaveLength(1);
  });
});

describe('back-to-back warnings', () => {
  let m = 0;
  const st = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `b${++m}`, at: m }) as PantheonEvent));
  it('stays quiet on the normal schedule', () => {
    expect(backToBackWarnings(planWeek(seed, cal, 2), st([]), d('2026-12-07'))).toEqual([]);
  });
  it('on Wed with Upper A and Lower B both overdue, warns for both pairs', () => {
    const w = backToBackWarnings(planWeek(seed, cal, 2), st([]), d('2026-12-09'));
    expect(w).toEqual([
      { kind: 'back_to_back', first: 'Lower B', then: 'Lower A', hours: 24, minHours: 48 },
      { kind: 'back_to_back', first: 'Upper A', then: 'Upper B', hours: 0, minHours: 48 },
    ]);
  });
});
