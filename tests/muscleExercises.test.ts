import { describe, expect, it } from 'vitest';
import { createCalendar } from '../src/date/program';
import { seed } from '../src/seed/load';
import type { Location } from '../src/seed/schema';
import { exercisesFor } from '../src/ui/body/exercises';
import { REGION_NAME, muscleMap, type Region } from '../src/ui/body/regions';
import { planWeek } from '../src/week/plan';

const cal = createCalendar(seed);
const REGIONS = Object.keys(REGION_NAME) as Region[];
const at = (region: Region, week = 1, where?: Location) => exercisesFor(planWeek(seed, cal, week, () => where), region, cal.isDeload(week));
const names = (region: Region, week = 1, where?: Location) => at(region, week, where).flatMap((s) => s.exercises.map((x) => x.exercise));

describe('exercises for a muscle', () => {
  it('finds at least one exercise for every muscle on the statues', () => {
    expect(REGIONS.filter((r) => at(r).length === 0)).toEqual([]);
  });

  it('lists every exercise under each muscle it works, and nowhere else', () => {
    for (const session of seed.sessions) {
      for (const item of session.items) {
        const worked = muscleMap(item.muscles ?? []);
        for (const region of REGIONS) {
          const found = at(region).flatMap((s) => s.exercises).find((x) => x.itemId === item.id);
          expect(found?.kind, `${item.id} under ${region}`).toBe(worked.get(region));
        }
      }
    }
  });

  it('groups by session in the order of the week and keeps the seed order inside a session', () => {
    const chest = at('chest');
    expect(chest.map((s) => s.name)).toEqual(['Upper A', 'Upper B']);
    const order = seed.sessions.find((s) => s.id === 'upper_a')!.items.map((i) => i.id);
    const ids = chest[0]!.exercises.map((x) => x.itemId);
    expect(ids).toEqual([...ids].sort((a, b) => order.indexOf(a) - order.indexOf(b)));
  });

  it('marks the first listed muscle as main and the rest as also worked', () => {
    const bench = at('chest')[0]!.exercises.find((x) => x.itemId === 'ua_1a')!;
    expect(bench.kind).toBe('main');
    expect(at('triceps')[0]!.exercises.find((x) => x.itemId === 'ua_1a')!.kind).toBe('also');
  });

  it('names each exercise for the place its session is done that week', () => {
    expect(names('lats', 1, 'home')).toContain('Pull-up');
    expect(names('lats', 1, 'office')).toContain('Lat pulldown');
    expect(at('lats', 1, 'office').every((s) => s.location === 'office')).toBe(true);
  });

  it('gives the sets and reps for the week, halved on a deload week', () => {
    const bench = (week: number) => at('chest', week).flatMap((s) => s.exercises).find((x) => x.itemId === 'ua_1a')!;
    expect(bench(1).rx).toBe('4 × 6–10');
    const deload = Array.from({ length: 20 }, (_, i) => i + 1).find((w) => cal.isDeload(w))!;
    expect(bench(deload).rx).toBe('2 × 6–10');
  });

  it('still lists an exercise that starts in a later week, saying when it starts', () => {
    const chop = (week: number) => at('obliques', week).flatMap((s) => s.exercises).find((x) => x.itemId === 'lb_6')!;
    expect(chop(1)).toMatchObject({ exercise: 'Half-kneeling band chop', fromWeek: 3 });
    expect(chop(1).rx).toBeUndefined();
    expect(chop(3).fromWeek).toBeUndefined();
    expect(chop(3).rx).toBeDefined();
  });
});
