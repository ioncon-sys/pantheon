import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { loggedSets } from '../src/game/stats';
import { computeGame } from '../src/game/xp';
import { seed } from '../src/seed/load';
import { foldEvents, locationKey, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { countingFrom, isWarmUp } from '../src/week/season';
import { targetFor, variantInfo } from '../src/week/targets';

const cal = createCalendar(seed);
let n = 0;
/** Stamps each event at noon Vancouver time on its own date, in the order given. */
const stamp = (events: NewEvent[]): PantheonEvent[] =>
  events.map((e) => ({ ...e, id: `r${++n}`, at: ('on' in e ? Date.parse(`${e.on}T20:00:00Z`) : 0) + ++n }) as PantheonEvent);
const stateOn = (events: NewEvent[], today: string) => foldEvents(stamp(events), countingFrom(seed.program, d(today)));

function targetOf(state: ReturnType<typeof foldEvents>, week: number, itemId: string, today: string) {
  const plan = planWeek(seed, cal, week, (id) => state.locations.get(locationKey(week, id)));
  const session = plan.sessions.find((s) => s.items.some((i) => i.template.id === itemId))!;
  const item = session.items.find((i) => i.template.id === itemId)!;
  return targetFor(item, variantInfo(item, session, seed), state, seed, cal, d(today));
}

const smith = (week: number, on: string, load: number, ...reps: number[]): NewEvent => ({
  kind: 'sets', week, key: `w${week}:la_1`, on: d(on), variant: 'la_1@office', sets: reps.map((r) => ({ load, reps: r })),
});
/** December, on the program's first calendar: logged sets, a plain check, a habit, a body-weight check-in and his own target. */
const december: NewEvent[] = [
  smith(1, '2026-12-03', 135, 8, 8, 8),
  { kind: 'done', week: 1, key: 'w1:lb_5', on: d('2026-12-01') },
  { kind: 'habit', week: 1, on: d('2026-12-02'), habitId: 'mobility_morning', done: true },
  { kind: 'checkin', week: 1, on: d('2026-12-06'), bodyweight_lb: 165 },
  { kind: 'target', week: 2, variant: 'ua_3@home', on: d('2026-12-07'), load: 20, reps: 12 },
];

describe('the year starts on 1 January: stats reset, weights kept', () => {
  it('on day 1 nothing from December counts: no checks, no XP, no weight lifted', () => {
    const state = stateOn(december, '2027-01-01');
    expect(state.items.size).toBe(0);
    expect(state.habits.size).toBe(0);
    expect(computeGame(seed, cal, state, d('2027-01-01')).total).toBe(0);
    expect(loggedSets(seed, state)).toEqual([]);
  });

  it('the weights carry over: week 1 builds on the last December session, and says why', () => {
    const target = targetOf(stateOn(december, '2027-01-01'), 1, 'la_1', '2027-01-07');
    expect(target).toMatchObject({ status: 'set', load: 140, flags: ['jump'] });
    expect(target?.why).toMatch(/last time/i);
  });

  it('his own targets and body-weight check-ins are weights too, and stay', () => {
    const state = stateOn(december, '2027-01-01');
    expect(state.overrides.get('ua_3@home')).toMatchObject({ load: 20, reps: 12 });
    expect(state.checkins.get(d('2026-12-06'))?.lb).toBe(165);
  });

  it('a December session that was un-checked is not carried', () => {
    const state = stateOn([...december, { kind: 'reset', week: 1, key: 'w1:la_1', on: d('2026-12-03') }], '2027-01-01');
    expect(state.carried.has('la_1@office')).toBe(false);
    expect(targetOf(state, 1, 'la_1', '2027-01-07')?.status).toBe('find_start');
  });

  it('a carried session is the bar to beat, never a record itself', () => {
    const heavier = [smith(1, '2026-12-03', 135, 8, 8, 8), smith(2, '2026-12-10', 140, 8, 8, 8)];
    const same = stateOn([...heavier, smith(1, '2027-01-07', 140, 8, 8, 8)], '2027-01-12');
    expect(computeGame(seed, cal, same, d('2027-01-12')).prs).toEqual([]);
    const better = stateOn([...heavier, smith(1, '2027-01-07', 145, 8, 8, 8)], '2027-01-12');
    expect(computeGame(seed, cal, better, d('2027-01-12')).prs).toEqual([{ variant: 'la_1@office', on: '2027-01-07', week: 1 }]);
  });

  it('January records count as usual', () => {
    const state = stateOn([...december, smith(1, '2027-01-07', 140, 8, 8, 8)], '2027-01-08');
    expect(state.items.get('w1:la_1')?.status).toBe('done');
    expect(computeGame(seed, cal, state, d('2027-01-08')).total).toBeGreaterThan(0);
    expect(loggedSets(seed, state)).toHaveLength(3);
  });
});

describe('the warm-up before day 1', () => {
  it('runs until 31 December', () => {
    expect(isWarmUp(seed.program, d('2026-12-31'))).toBe(true);
    expect(isWarmUp(seed.program, d('2027-01-01'))).toBe(false);
  });

  it('shows this week only: the list is clean each Monday and earlier sessions still set the weights', () => {
    const events = [...december, smith(1, '2026-12-15', 140, 8, 8, 7)];
    const tuesday = stateOn(events, '2026-12-15');
    expect([...tuesday.items.keys()]).toEqual(['w1:la_1']);
    expect(tuesday.carried.get('la_1@office')).toHaveLength(1);
    const nextMonday = stateOn(events, '2026-12-21');
    expect(nextMonday.items.size).toBe(0);
    expect(nextMonday.carried.get('la_1@office')?.map((s) => s.on)).toEqual(['2026-12-03', '2026-12-15']);
  });

  it('a warm-up session sets the weight for week 1 and earns nothing once the year begins', () => {
    const state = stateOn([smith(1, '2026-12-29', 140, 8, 8, 8)], '2027-01-01');
    expect(state.items.size).toBe(0);
    expect(targetOf(state, 1, 'la_1', '2027-01-07')).toMatchObject({ status: 'set', load: 145 });
    expect(computeGame(seed, cal, state, d('2027-01-01')).total).toBe(0);
  });
});

describe('Start over keeps the weights too', () => {
  it('hides the checks and stats, carries the sessions, and restoring brings it all back', () => {
    const [sets, check, archive, restore] = stamp([
      smith(1, '2027-01-07', 135, 8, 8, 8),
      { kind: 'done', week: 1, key: 'w1:lb_5', on: d('2027-01-05') },
      { kind: 'archive', week: 2, archived: true },
      { kind: 'archive', week: 2, archived: false },
    ]) as [PantheonEvent, PantheonEvent, PantheonEvent, PantheonEvent];
    archive.at = sets.at + 10;
    restore.at = sets.at + 20;
    const since = countingFrom(seed.program, d('2027-01-12'));
    const reset = foldEvents([sets, check, archive], since);
    expect(reset.items.size).toBe(0);
    expect(targetOf(reset, 2, 'la_1', '2027-01-14')).toMatchObject({ status: 'set', load: 140 });
    expect(computeGame(seed, cal, reset, d('2027-01-12')).total).toBe(0);
    const back = foldEvents([sets, check, archive, restore], since);
    expect(back.items.size).toBe(2);
    expect(back.carried.size).toBe(0);
  });
});
