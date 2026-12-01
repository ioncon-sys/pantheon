import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { seed } from '../src/seed/load';
import { foldEvents, locationKey, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { historyFor, targetFor, variantInfo } from '../src/week/targets';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `t${++n}`, at: ++n }) as PantheonEvent));

function targetOf(events: NewEvent[], week: number, itemId: string, today: string) {
  const state = fold(events);
  const plan = planWeek(seed, cal, week, (id) => state.locations.get(locationKey(week, id)));
  const session = plan.sessions.find((s) => s.items.some((i) => i.template.id === itemId))!;
  const item = session.items.find((i) => i.template.id === itemId)!;
  const info = variantInfo(item, session, seed);
  return { info, target: targetFor(item, info, state, seed, cal, d(today)), state };
}

const smith = (week: number, on: string, ...reps: number[]): NewEvent => ({
  kind: 'sets', week, key: `w${week}:la_1`, on: d(on), variant: 'la_1@office', sets: reps.map((r) => ({ load: 135, reps: r })),
});

describe('targets from the event log', () => {
  it('week 2 target builds on week 1; week 1 own log does not move its own target', () => {
    const events = [smith(1, '2026-12-03', 8, 8, 8)];
    expect(targetOf(events, 2, 'la_1', '2026-12-10').target).toMatchObject({ load: 140, flags: ['jump'] });
    expect(targetOf(events, 1, 'la_1', '2026-12-03').target?.status).toBe('find_start');
  });

  it('an un-checked session no longer counts as history', () => {
    const events: NewEvent[] = [smith(1, '2026-12-03', 8, 8, 8), { kind: 'reset', week: 1, key: 'w1:la_1', on: d('2026-12-03') }];
    expect(targetOf(events, 2, 'la_1', '2026-12-10').target?.status).toBe('find_start');
  });

  it('switching Lower A to Home in week 2 uses a separate variant and leaves week 1 alone', () => {
    const events: NewEvent[] = [smith(1, '2026-12-03', 8, 8, 8), { kind: 'location', week: 2, sessionId: 'lower_a', location: 'home' }];
    const w2 = targetOf(events, 2, 'la_1', '2026-12-10');
    expect(w2.info.variant).toBe('la_1@home');
    expect(w2.target?.status).toBe('find_start');
    expect(targetOf(events, 1, 'la_1', '2026-12-03').info.variant).toBe('la_1@office');
    expect(historyFor(w2.state, 'la_1@office', 3, cal)).toHaveLength(1);
  });

  it('a manual target persists across reloads of the log (M2 acceptance)', () => {
    const events: NewEvent[] = [smith(1, '2026-12-03', 8, 8, 8), { kind: 'target', week: 2, variant: 'la_1@office', on: d('2026-12-08'), load: 150, reps: 6 }];
    expect(targetOf(events, 2, 'la_1', '2026-12-10').target).toMatchObject({ load: 150, flags: ['override'] });
  });

  it('a long sick pass before the next session lightens the first session back', () => {
    const events: NewEvent[] = [
      smith(1, '2026-12-03', 8, 7, 7),
      { kind: 'excuse', week: 2, key: 'w2:la_1', on: d('2026-12-10'), reason: 'sick' },
    ];
    expect(targetOf(events, 3, 'la_1', '2026-12-17').target).toMatchObject({ load: 120, flags: ['returning'] });
  });

  it('sprints and the warm-up have no numeric target', () => {
    expect(targetOf([], 1, 'sc_1', '2026-12-05').target).toBeUndefined();
    expect(targetOf([], 1, 'sc_0', '2026-12-05').target).toBeUndefined();
  });
});
