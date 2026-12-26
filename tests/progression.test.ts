import { describe, expect, it } from 'vitest';
import { addDays, localDate as d, type LocalDate } from '../src/date/civil';
import { equipmentOf, loadScale, type LoadScale } from '../src/engine/equipment';
import { nextTarget, type LoggedSession, type Mode, type Override, type SetLog, type Target, type Technique } from '../src/engine/progression';
import type { Location } from '../src/seed/schema';
import { seed } from './decemberSeed';
import { prescriptionAt } from '../src/seed/variants';

const START = d('2026-12-01');
const sessionOf = (id: string) => seed.sessions.find((s) => s.items.some((i) => i.id === id))!;

function setup(id: string, location: Location) {
  const session = sessionOf(id);
  const item = session.items.find((i) => i.id === id)!;
  const rx = prescriptionAt(item, location);
  const eq = equipmentOf(item, rx, location, session.location);
  const mode: Mode = item.type === 'timed' ? 'timed' : item.type === 'distance' ? 'carry' : eq === 'bodyweight' ? 'reps' : 'load';
  return { item, rx, scale: loadScale(eq, location, seed), mode };
}

let clock = 0;
const s = (week: number, sets: SetLog[], technique?: Technique, isDeload = false): LoggedSession => ({
  on: addDays(START, (week - 1) * 7),
  at: ++clock,
  week,
  isDeload,
  sets,
  technique,
});
const sets = (load: number, ...reps: number[]): SetLog[] => reps.map((r) => ({ load, reps: r }));

function target(id: string, location: Location, history: LoggedSession[], opts: { isDeload?: boolean; today?: LocalDate; override?: Override; excused?: boolean; scale?: LoadScale } = {}): Target {
  const base = setup(id, location);
  return nextTarget({
    ...base,
    scale: opts.scale ?? base.scale,
    history,
    override: opts.override,
    isDeload: opts.isDeload ?? false,
    today: opts.today ?? addDays(START, history.length * 7),
    deload: seed.program.deload,
    stallWeeks: seed.progression.stall_flag_weeks,
    excusedSinceLast: opts.excused ?? false,
  });
}

describe('first session', () => {
  it('never guesses a weight: asks Casey to find a starting weight', () => {
    const t = target('la_1', 'office', []);
    expect(t).toMatchObject({ status: 'find_start', sets: 3, flags: [] });
    expect(t.load).toBeUndefined();
    expect(t.why).toMatch(/Find a weight you can lift for 6–8 reps with 1–3 reps left/);
    expect(t.why).not.toMatch(/first time|baseline/i);
  });

  it('a new variant does not borrow numbers from another location', () => {
    expect(target('la_1', 'home', []).status).toBe('find_start');
  });
});

describe('double progression on fine steps (M2 acceptance)', () => {
  it('top of the range on every set raises the Smith squat by 5 lb and resets reps', () => {
    const t = target('la_1', 'office', [s(1, sets(135, 8, 8, 8))]);
    expect(t).toMatchObject({ status: 'set', load: 140, reps: [6, 6, 6], flags: ['jump'] });
    expect(t.why).toBe('Hit 8 reps on all 3 sets at 135 lb last time, so +5 lb.');
  });

  it('falling short keeps the load and adds a rep where needed', () => {
    const t = target('la_1', 'office', [s(1, sets(135, 8, 7, 6))]);
    expect(t).toMatchObject({ load: 135, reps: [8, 8, 7] });
    expect(t.why).toBe('Same 135 lb. Add a rep to the sets that fell short last time (8, 7, 6).');
  });

  it('a last set ground out below the RIR floor does not count as the top', () => {
    const t = target('la_1', 'office', [s(1, [{ load: 135, reps: 8 }, { load: 135, reps: 8 }, { load: 135, reps: 8, rir: 0 }])]);
    expect(t.load).toBe(135);
  });

  it('dumbbells have no ceiling: 65 lb goes to 70 at the office and at home', () => {
    expect(target('ua_1a', 'office', [s(1, sets(65, 10, 10, 10, 10))])).toMatchObject({ load: 70, flags: ['jump'] });
    expect(target('ua_1a', 'home', [s(1, sets(50, 10, 10, 10, 10))])).toMatchObject({ load: 55, flags: ['jump'] });
  });

  it('home dumbbells step 5 lb like everything else', () => {
    expect(target('ua_1a', 'home', [s(1, sets(40, 10, 10, 10, 10))]).load).toBe(45);
  });

  it('bodyweight work adds 5 lb once every set hits the top', () => {
    expect(target('ua_1b', 'home', [s(1, sets(0, 10, 10, 10))])).toMatchObject({ load: 5, reps: [6, 6, 6] });
    expect(target('ua_1b', 'home', [s(1, sets(0, 10, 10, 10))]).why).toMatch(/belt or backpack/);
  });

  it('band moves progress to a stronger band, not a belt', () => {
    const t = target('lb_2a', 'home', [s(1, sets(0, 15, 15, 15))]);
    expect(t).toMatchObject({ load: 5, reps: [10, 10, 10] });
    expect(t.why).toMatch(/stronger band/);
  });
});

describe('fixed dumbbell lists (engine, SPEC case 9)', () => {
  // Targets now use 5 lb steps everywhere; the engine still handles a fixed list of loads.
  const homeLoads = [10, 20, 30, 40, 50];
  const HOME: LoadScale = { kind: 'discrete', loads: homeLoads };

  it('only ever targets 10, 20, 30, 40 or 50 lb', () => {
    let history: LoggedSession[] = [s(1, sets(10, 12, 12, 12, 12))];
    for (let w = 2; w < 60; w++) {
      const t = target('ua_4', 'home', history, { scale: HOME });
      expect(homeLoads).toContain(t.load);
      const reps = t.reps!.map((r) => r + 3); // Casey beats every target
      history = [...history, s(w, sets(t.load!, ...reps), t.technique)];
    }
  });

  it('jumps only when the predicted reps at the next load reach reps_min - 2', () => {
    // DB bench 40 x 10 on 4 sets: e1RM 53.3 lb, about 2 reps at 50 lb. Need 4. No jump.
    const notYet = target('ua_1a', 'home', [s(1, sets(40, 10, 10, 10, 10))], { scale: HOME });
    expect(notYet).toMatchObject({ load: 40, reps: [11, 11, 11, 11], flags: [] });
    expect(notYet.why).toBe('You hit the top of the range at 40 lb, but 50 lb is still too big a jump: you would likely get about 2 reps there, and you need 4. Stay at 40 lb and build to 15 reps first.');
    // 40 x 15: e1RM 60 lb, about 6 reps at 50 lb. Jump.
    const ready = target('ua_1a', 'home', [s(1, sets(40, 15, 15, 15, 15))], { scale: HOME });
    expect(ready).toMatchObject({ load: 50, reps: [6, 6, 6, 6], flags: ['jump'] });
  });

  it('climbs the whole ladder: reps, extended range, tempo, pause, harder variation, jump', () => {
    // RDL 6-10 reps, harder variation listed. 20 lb never predicts enough at 30 until the end.
    const steps: { reps: number[]; tech?: Technique }[] = [
      { reps: [10, 10, 10] }, // top of range -> extend to 15
      { reps: [15, 15, 15] }, // extended done -> tempo at 8
      { reps: [10, 10, 10], tech: 'tempo' }, // -> pause
      { reps: [10, 10, 10], tech: 'pause' }, // -> harder (single-leg)
    ];
    let history: LoggedSession[] = [];
    const seen: (Technique | undefined)[] = [];
    steps.forEach((st, i) => {
      history = [...history, s(i + 1, sets(10, ...st.reps), st.tech)];
      seen.push(target('lb_1', 'home', history, { scale: HOME }).technique);
    });
    expect(seen).toEqual([undefined, 'tempo', 'pause', 'harder']);
    expect(target('lb_1', 'home', history, { scale: HOME }).why).toMatch(/Next: Single-leg DB RDL, reset to 8 reps/);
  });

  it('after the ladder, offers the jump with a confirm flag', () => {
    const t = target('lb_1', 'home', [s(1, sets(10, 10, 10, 10), 'harder')], { scale: HOME });
    expect(t).toMatchObject({ load: 20, flags: ['confirm_jump'] });
  });

  it('at 50 lb with the ladder used up, shows "Equipment ceiling"', () => {
    const t = target('lb_1', 'home', [s(1, sets(50, 10, 10, 10), 'harder')], { scale: HOME });
    expect(t.flags).toEqual(['ceiling']);
    expect(t.load).toBe(50);
    expect(t.why).toMatch(/^Equipment ceiling: 50 lb is the heaviest you have here/);
    expect(t.why).toMatch(/single-leg db rdl, do it at the office, or add micro-plates/);
  });

  it('falling below the range right after a jump is not a miss', () => {
    const history = [s(1, sets(30, 15, 15, 15, 15)), s(2, sets(40, 7, 6, 5, 5)), s(3, sets(40, 8, 7, 5, 5))];
    const t = target('ua_1a', 'home', history, { scale: HOME });
    expect(t.flags).toEqual(['after_jump']);
    expect(t.load).toBe(40);
  });
});

describe('hold and reduce rules', () => {
  const miss = (w: number) => s(w, sets(135, 6, 5, 5));
  it('holds after two misses in a row, suggests 5-10% less after three', () => {
    expect(target('la_1', 'office', [s(1, sets(135, 7, 7, 7)), miss(2), miss(3)]).flags).toEqual(['hold']);
    const t = target('la_1', 'office', [s(1, sets(135, 7, 7, 7)), miss(2), miss(3), miss(4)]);
    expect(t).toMatchObject({ load: 120, flags: ['reduce'] });
  });
});

describe('deload weeks (M2 acceptance)', () => {
  it('halves sets and drops to 90% on fine steps', () => {
    const t = target('la_1', 'office', [s(5, sets(135, 8, 7, 7))], { isDeload: true });
    expect(t).toMatchObject({ sets: 2, load: 120, reps: [6, 6], flags: ['deload'] });
  });

  it('keeps a fixed dumbbell when the next one down is too far', () => {
    const t = target('ua_4', 'home', [s(5, sets(20, 15, 15, 14, 14))], { isDeload: true, scale: { kind: 'discrete', loads: [10, 20, 30, 40, 50] } });
    expect(t).toMatchObject({ sets: 2, load: 20, flags: ['deload'] });
    expect(t.why).toMatch(/keep 20 lb/);
  });

  it('after a deload, resumes from the pre-deload working load', () => {
    const history = [s(5, sets(135, 8, 8, 8)), s(6, sets(120, 6, 6), undefined, true)];
    expect(target('la_1', 'office', history)).toMatchObject({ load: 140, flags: ['jump'] });
  });
});

describe('manual override (M2 acceptance)', () => {
  it('a manual target sticks until the next session is logged, then the engine builds from what was logged', () => {
    const history = [s(1, sets(135, 8, 8, 8))];
    const override: Override = { at: ++clock, on: d('2026-12-09'), load: 155, reps: 6 };
    const t = target('la_1', 'office', history, { override });
    expect(t).toMatchObject({ load: 155, reps: [6, 6, 6], flags: ['override'] });
    expect(t.why).toBe('You set 155 lb for 6 reps on Wed 9. The next targets build from what you log.');
    const after = [...history, s(2, sets(155, 6, 6, 6))];
    expect(target('la_1', 'office', after, { override })).toMatchObject({ load: 155, reps: [7, 7, 7] });
  });
});

describe('returning from a sick or hurt pass', () => {
  it('more than 7 days away drops about 10% for the first session', () => {
    const t = target('la_1', 'office', [s(1, sets(135, 8, 7, 7))], { excused: true, today: d('2026-12-20') });
    expect(t).toMatchObject({ load: 120, flags: ['returning'] });
    expect(t.why).toMatch(/Back after 19 days off/);
  });
});

describe('stall flag', () => {
  it('flags three weeks without progress in any measure', () => {
    const flat = [1, 2, 3, 4].map((w) => s(w, sets(135, 7, 7, 6)));
    const t = target('la_1', 'office', flat);
    expect(t.flags).toEqual(['stall']);
    expect(t.why).toMatch(/No progress in 3 weeks/);
  });

  it('any improvement clears it', () => {
    const rising = [s(1, sets(135, 7, 7, 6)), s(2, sets(135, 7, 7, 6)), s(3, sets(135, 7, 7, 7)), s(4, sets(135, 7, 7, 6))];
    expect(target('la_1', 'office', rising).flags).toEqual([]);
  });
});

describe('timed holds and carries', () => {
  it('dead hangs add 5 s up to 60 s, then add load', () => {
    expect(target('sc_3', 'home', [s(1, [{ seconds: 40 }, { seconds: 35 }, { seconds: 30 }])])).toMatchObject({ seconds: [45, 40, 35] });
    expect(target('sc_3', 'home', [s(1, [{ seconds: 60 }, { seconds: 60 }, { seconds: 60 }])])).toMatchObject({ load: 5, seconds: [30, 30, 30] });
  });

  it('carries add load first, then distance at the heaviest dumbbell', () => {
    expect(target('sc_4', 'home', [s(1, [30, 30, 30].map((m) => ({ load: 30, distance_m: m })))])).toMatchObject({ load: 35, distance_m: 30 });
    expect(target('sc_4', 'home', [s(1, [30, 30, 30].map((m) => ({ load: 50, distance_m: m })))], { scale: { kind: 'discrete', loads: [10, 20, 30, 40, 50] } })).toMatchObject({ load: 50, distance_m: 40 });
  });
});
