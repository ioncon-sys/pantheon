import { describe, expect, it } from 'vitest';
import raw from '../data/program.seed.json';
import { parseSeed, seed, SeedValidationError } from '../src/seed/load';

const clone = () => structuredClone(raw) as Record<string, any>;
const errorsFor = (mutate: (s: Record<string, any>) => void): string[] => {
  const s = clone();
  mutate(s);
  try {
    parseSeed(s);
    return [];
  } catch (e) {
    if (e instanceof SeedValidationError) return e.issues;
    throw e;
  }
};

describe('program seed', () => {
  it('loads and validates with no unknown fields', () => {
    expect(seed.sessions.map((s) => s.id)).toEqual(['upper_a', 'lower_b', 'upper_b', 'lower_a', 'sprints_core']);
    expect(seed.sessions.flatMap((s) => s.items)).toHaveLength(41);
  });

  it('every item says whether it is upper, lower or core', () => {
    expect(errorsFor((s) => delete s.sessions[0].items[0].area).join()).toMatch(/area/);
    const of = (id: string) => seed.sessions.flatMap((s) => s.items).find((i) => i.id === id)!.area;
    expect([of('ua_1a'), of('la_1'), of('la_7'), of('sc_1'), of('sc_2'), of('lb_6')]).toEqual(['upper', 'lower', 'core', 'lower', 'upper', 'core']);
  });

  it('rejects unknown fields at any depth', () => {
    expect(errorsFor((s) => (s.surprise = 1))).not.toHaveLength(0);
    expect(errorsFor((s) => (s.program.deload.surprise = 1))).not.toHaveLength(0);
    expect(errorsFor((s) => (s.sessions[0].items[0].wieght = 20))).not.toHaveLength(0);
  });

  it('rejects broken references and inconsistent schedule data', () => {
    expect(errorsFor((s) => (s.weekly_schedule[0].session_id = 'upper_z')).join()).toMatch(/unknown session/);
    // A Friday start with a short first week would leave Monday to Thursday's sessions before day 1.
    expect(errorsFor((s) => (s.program.first_week_end_date = '2027-01-03')).join()).toMatch(/no override/);
    expect(errorsFor((s) => (s.program.first_week_end_date = '2027-01-11')).join()).toMatch(/first_week_end_date/);
    expect(errorsFor((s) => (s.program.first_week_end_date = '2027-01-17')).join()).toMatch(/first_week_end_date/);
    expect(errorsFor((s) => (s.sessions[1].scheduled_weekday = 3)).join()).toMatch(/disagrees/);
  });

  it('rejects bad prescriptions', () => {
    expect(errorsFor((s) => (s.sessions[0].items[0].reps_min = 12)).join()).toMatch(/reps_min is above reps_max/);
    expect(errorsFor((s) => delete s.sessions[0].items[0].sets).join()).toMatch(/missing "sets"/);
    expect(errorsFor((s) => (s.sessions[0].items[1].order = 9)).join()).toMatch(/order/);
    expect(errorsFor((s) => (s.sessions[0].items[1].id = 'ua_1a')).join()).toMatch(/duplicate/);
  });
});
