import type { EquipmentSettings } from '../week/events';
import type { Seed } from './schema';

/**
 * The seed with Casey's equipment settings applied. Program content is untouched; only the
 * equipment profile the progression engine reads changes.
 */
export function withEquipment(seed: Seed, e: EquipmentSettings | undefined): Seed {
  if (!e) return seed;
  const p = seed.progression.equipment_profiles;
  return {
    ...seed,
    progression: {
      ...seed.progression,
      increments_lb: { ...seed.progression.increments_lb, machine_or_cable: e.machineStep ?? seed.progression.increments_lb.machine_or_cable },
      equipment_profiles: {
        home: {
          ...p.home,
          dumbbells_lb_per_hand: e.homeDumbbells?.length ? [...e.homeDumbbells].sort((a, b) => a - b) : p.home.dumbbells_lb_per_hand,
          micro_plates_lb: e.homeMicroPlates ?? p.home.micro_plates_lb,
        },
        office: {
          ...p.office,
          smith_machine: { ...p.office.smith_machine, empty_bar_lb: e.smithEmptyBar ?? p.office.smith_machine.empty_bar_lb },
          dumbbells_lb_per_hand: {
            max: e.officeDumbbellMax ?? p.office.dumbbells_lb_per_hand.max,
            step_lb: e.officeDumbbellStep ?? p.office.dumbbells_lb_per_hand.step_lb,
          },
        },
      },
    },
  };
}

/** The seed with Casey's program settings applied (deload rhythm). */
export function withProgram(seed: Seed, p: { deloadEvery?: number } | undefined): Seed {
  if (!p?.deloadEvery) return seed;
  return { ...seed, program: { ...seed.program, deload: { ...seed.program.deload, every_n_weeks: p.deloadEvery } } };
}
