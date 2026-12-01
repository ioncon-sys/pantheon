import { describe, expect, it } from 'vitest';
import { deloadTarget } from '../src/engine/deload';
import { seed } from '../src/seed/load';

const home = seed.progression.equipment_profiles.home.dumbbells_lb_per_hand;
const { load_multiplier: mult, fixed_load_rule } = seed.program.deload;
const target = (working: number, loads: readonly number[] = home) => deloadTarget(working, loads, mult, fixed_load_rule.min_ratio);

describe('deload targets', () => {
  it('keeps the dumbbell when the next one down is too big a drop', () => {
    for (const w of [10, 20, 30, 40]) expect(target(w)).toMatchObject({ load: w, keepsLoad: true });
    expect(target(20).why).toMatch(/10 lb would be too big a drop.*keep 20 lb/);
    expect(target(10).why).toMatch(/no lighter load/);
  });

  it('drops a dumbbell when the step is small enough (50 -> 40 is 80%)', () => {
    expect(target(50)).toMatchObject({ load: 40, keepsLoad: false });
  });

  it('rounds down to the nearest load when the steps are fine (Smith machine, 5 lb steps)', () => {
    const smith = Array.from({ length: 60 }, (_, i) => 30 + 5 * i);
    expect(target(135, smith)).toMatchObject({ load: 120, keepsLoad: false }); // 0.9 x 135 = 121.5
    expect(target(100, smith)).toMatchObject({ load: 90, keepsLoad: false });
  });

  it('only ever returns a load that exists', () => {
    for (const w of home) expect(home).toContain(target(w).load);
  });
});
