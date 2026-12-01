/**
 * Recovery gaps the app warns about (SPEC 8, seed schedule_rules). Warn only, never block.
 * Session ids refer to data/program.seed.json.
 */
export const RECOVERY_RULES = [{ first: 'lower_b', then: 'sprints_core', minHours: 72 }] as const;
