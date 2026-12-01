import { describe, expect, it } from 'vitest';
import { localDate as d } from '../src/date/civil';
import { createCalendar } from '../src/date/program';
import { loadScale, nextLoad } from '../src/engine/equipment';
import { withEquipment } from '../src/seed/equipment';
import { seed } from '../src/seed/load';
import { foldEvents, locationKey, type NewEvent, type PantheonEvent } from '../src/week/events';
import { planWeek } from '../src/week/plan';
import { targetFor, variantInfo } from '../src/week/targets';

const cal = createCalendar(seed);
let n = 0;
const fold = (events: NewEvent[]) => foldEvents(events.map((e) => ({ ...e, id: `q${++n}`, at: ++n }) as PantheonEvent));

describe('equipment settings', () => {
  it('micro-plates add their weight per hand to each fixed dumbbell', () => {
    const eq = withEquipment(seed, { homeMicroPlates: [2.5] });
    expect(loadScale('dumbbell', 'home', eq)).toEqual({ kind: 'discrete', loads: [10, 12.5, 20, 22.5, 30, 32.5, 40, 42.5, 50, 52.5] });
  });

  it('confirmed office steps and Smith bar weight replace the assumptions', () => {
    const eq = withEquipment(seed, { officeDumbbellStep: 2.5, officeDumbbellMax: 80, smithEmptyBar: 20 });
    expect(nextLoad(loadScale('dumbbell', 'office', eq)!, 40)).toBe(42.5);
    expect(nextLoad(loadScale('dumbbell', 'office', eq)!, 77.5)).toBe(80);
    expect(loadScale('smith', 'office', eq)).toMatchObject({ min: 20 });
  });

  it('with micro-plates, a lateral raise at 20 x 20 can step to 22.5 instead of climbing the whole ladder', () => {
    const events: NewEvent[] = [
      { kind: 'equipment', week: 1, homeMicroPlates: [2.5] },
      { kind: 'sets', week: 1, key: 'w1:ua_4', on: d('2026-12-04'), variant: 'ua_4@home', sets: [20, 20, 20, 20].map((r) => ({ load: 20, reps: r })) },
    ];
    const state = fold(events);
    const eq = withEquipment(seed, state.equipment);
    const plan = planWeek(eq, cal, 2, (id) => state.locations.get(locationKey(2, id)));
    const session = plan.sessions.find((s) => s.template.id === 'upper_a')!;
    const item = session.items.find((i) => i.template.id === 'ua_4')!;
    expect(targetFor(item, variantInfo(item, session, eq), state, eq, cal, d('2026-12-07'))).toMatchObject({ load: 22.5, flags: ['jump'] });
  });

  it('the program content itself never changes', () => {
    const eq = withEquipment(seed, { homeMicroPlates: [2.5], machineStep: 2.5 });
    expect(eq.sessions).toBe(seed.sessions);
    expect(eq.weekly_schedule).toBe(seed.weekly_schedule);
  });
});
