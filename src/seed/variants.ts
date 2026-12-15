import type { ItemTemplate, Location } from './schema';

export interface Prescription {
  exercise: string;
  sets?: number;
  reps_min?: number;
  reps_max?: number;
  rest_sec?: number;
  per_side: boolean;
  /** Form hint: how to do the movement well at this location. */
  cue?: string;
  /** Side notes (kit options, what to cut first), the location's own first. */
  note?: string;
  /** Stated equipment, when the name does not carry it. */
  kit?: Kit;
}

type Kit = 'dumbbell' | 'smith' | 'machine' | 'barbell' | 'bodyweight';

/** The exercise and prescription for an item at a location. Variant fields override the item's. */
export function prescriptionAt(item: ItemTemplate, location: Location): Prescription {
  const v = item.variants?.[location];
  const own: Exclude<typeof v, string | undefined> = typeof v === 'object' ? v : { exercise: v ?? item.exercise };
  return {
    exercise: own.exercise,
    sets: own.sets ?? item.sets,
    reps_min: own.reps_min ?? item.reps_min,
    reps_max: own.reps_max ?? item.reps_max,
    rest_sec: own.rest_sec ?? item.rest_sec,
    per_side: own.per_side ?? item.per_side ?? false,
    cue: own.cue ?? item.cue,
    note: [own.note, item.note].filter(Boolean).join(' ') || undefined,
    kit: own.kit,
  };
}
