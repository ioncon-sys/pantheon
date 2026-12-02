/** Body regions drawn on the muscle map, and how the seed's muscle names map onto them. */
export type Region =
  | 'chest' | 'frontDelt' | 'sideDelt' | 'rearDelt' | 'biceps' | 'triceps' | 'forearms'
  | 'upperBack' | 'lats' | 'lowerBack' | 'abs' | 'obliques'
  | 'glutes' | 'quads' | 'adductors' | 'hamstrings' | 'calves';

/** Plain names for the map's caption. */
export const REGION_NAME: Record<Region, string> = {
  chest: 'chest', frontDelt: 'front shoulders', sideDelt: 'side shoulders', rearDelt: 'rear shoulders',
  biceps: 'biceps', triceps: 'triceps', forearms: 'forearms', upperBack: 'upper back', lats: 'lats',
  lowerBack: 'lower back', abs: 'abs', obliques: 'obliques', glutes: 'glutes', quads: 'quads',
  adductors: 'inner thighs', hamstrings: 'hamstrings', calves: 'calves',
};

/** Ordered: the first rule that matches wins, so specific names come before general ones. */
const RULES: readonly [RegExp, readonly Region[]][] = [
  [/rear delt/, ['rearDelt']],
  [/lateral delt|side delt/, ['sideDelt']],
  [/front delt/, ['frontDelt']],
  [/shoulder|delt/, ['frontDelt', 'sideDelt', 'rearDelt']],
  [/chest|pec/, ['chest']],
  [/tricep/, ['triceps']],
  [/bicep/, ['biceps']],
  [/forearm|brachioradialis|grip|wrist/, ['forearms']],
  [/lower back|erector/, ['lowerBack']],
  [/upper back|trap|rhomboid/, ['upperBack']],
  [/anti-lateral|oblique/, ['obliques', 'abs']],
  [/core/, ['abs', 'obliques']],
  [/\blats?\b|latissimus/, ['lats']],
  [/abs|abdominal/, ['abs']],
  [/glute/, ['glutes']],
  [/hamstring/, ['hamstrings']],
  [/adductor|inner thigh/, ['adductors']],
  [/quad|rectus femoris/, ['quads']],
  [/calf|calves/, ['calves']],
];

export function regionsFor(muscle: string): readonly Region[] {
  const m = muscle.toLowerCase();
  return RULES.find(([re]) => re.test(m))?.[1] ?? [];
}

/** A whole session: a region is main when it is any exercise's first muscle. */
export function sessionMap(lists: readonly (readonly string[])[]): Map<Region, 'main' | 'also'> {
  const out = new Map<Region, 'main' | 'also'>();
  for (const muscles of lists) for (const [r, s] of muscleMap(muscles)) if (out.get(r) !== 'main') out.set(r, s);
  return out;
}

/** The first muscle listed is the main one; the rest are secondary. */
export function muscleMap(muscles: readonly string[]): Map<Region, 'main' | 'also'> {
  const out = new Map<Region, 'main' | 'also'>();
  muscles.forEach((m, i) => {
    for (const r of regionsFor(m)) if (out.get(r) !== 'main') out.set(r, i === 0 ? 'main' : 'also');
  });
  return out;
}

/** Working sets per region: a set counts in full for an exercise's main muscle and half for the others. */
export function regionSets(sets: readonly { itemId: string }[], musclesOf: ReadonlyMap<string, readonly string[]>): Map<Region, number> {
  const out = new Map<Region, number>();
  for (const s of sets) {
    for (const [r, kind] of muscleMap(musclesOf.get(s.itemId) ?? [])) out.set(r, (out.get(r) ?? 0) + (kind === 'main' ? 1 : 0.5));
  }
  return out;
}

/** Steps of the weekly-volume ramp: upper bounds of each step, in sets. */
export const VOLUME_STEPS = [4, 9, 14] as const;
export function volumeStep(sets: number): 0 | 1 | 2 | 3 | 4 {
  if (sets <= 0) return 0;
  const i = VOLUME_STEPS.findIndex((max) => sets <= max);
  return (i < 0 ? 4 : i + 1) as 1 | 2 | 3 | 4;
}
