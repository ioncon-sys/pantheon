/**
 * Recovery gaps the app warns about (SPEC 8, seed schedule_rules). Warn only, never block.
 * Session ids refer to data/program.seed.json.
 */
export const RECOVERY_RULES = [{ first: 'lower_b', then: 'sprints_core', minHours: 72 }] as const;

/** Pairs that should not land on back-to-back days (SPEC 8). Either order. Warn only. */
export const NOT_BACK_TO_BACK = [
  ['lower_a', 'lower_b'],
  ['upper_a', 'upper_b'],
] as const;
