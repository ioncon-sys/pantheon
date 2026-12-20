/** Progression tunables (SPEC 6, seed progression). Seed values are read from the seed; these are the rest. */
export const PROGRESSION = {
  /** Every load, at home and at the office, goes up in this step (Casey, 19 Dec 2026). */
  loadStepLb: 5,
  /** Ladder step 2: reps allowed above reps_max at the same load, and the smaller allowance above 15 reps. */
  extendedReps: 5,
  extendedRepsHighRange: 3,
  /** Jump readiness: predicted reps at the next load must be at least reps_min minus this. */
  jumpSlack: 2,
  /** Sessions after a load increase in which missing the bottom of the range is expected. */
  afterJumpGrace: 2,
  /** Hold on this many misses in a row; suggest a reduction on the next. */
  holdAfterMisses: 2,
  reduceAfterMisses: 3,
  /** Suggested reduction: the heaviest load at or below this share of the working load. */
  reduceRatio: 0.925,
  /** Coming back from a sick or hurt pass longer than this many days: start about 10% lighter. */
  returnGapDays: 7,
  returnRatio: 0.9,
  /** Timed holds: add seconds up to the cap, then add load. */
  timedStepSec: 5,
  timedCapSec: 60,
  /** Carries: load first; at the heaviest load, add distance. */
  carryDistanceStepM: 10,
} as const;
