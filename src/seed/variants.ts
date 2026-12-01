import type { ItemTemplate, Location } from './schema';

export interface Prescription {
  exercise: string;
  sets?: number;
  reps_min?: number;
  reps_max?: number;
  rest_sec?: number;
  per_side: boolean;
}

/** The exercise and prescription for an item at a location. Variant fields override the item's. */
export function prescriptionAt(item: ItemTemplate, location: Location): Prescription {
  const v = item.variants?.[location];
  const own = typeof v === 'object' ? v : { exercise: v ?? item.exercise };
  return {
    exercise: own.exercise,
    sets: own.sets ?? item.sets,
    reps_min: own.reps_min ?? item.reps_min,
    reps_max: own.reps_max ?? item.reps_max,
    rest_sec: own.rest_sec ?? item.rest_sec,
    per_side: own.per_side ?? item.per_side ?? false,
  };
}
