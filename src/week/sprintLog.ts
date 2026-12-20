import type { SetLog } from '../engine/progression';

/** What a sprint log adds up to: runs, distance, each run's time and the total. */
export interface SprintSummary {
  runs: number;
  distance_m?: number;
  /** Seconds for each run that has a time, in order. */
  times: number[];
  /** Seconds of running for the whole block, when every run has a time (or an old log gave a block time). */
  total?: number;
  rest?: number;
}

/**
 * Sprints are logged one row per run, each with its own time (reps 1). Logs saved before 19 Dec 2026
 * are a single row for the whole block: reps run and one block time. Both read the same way here.
 */
export function sprintSummary(sets: readonly SetLog[]): SprintSummary {
  const first = sets[0];
  if (!first) return { runs: 0, times: [] };
  if (sets.length === 1 && first.reps !== undefined && first.reps !== 1) {
    return { runs: first.reps, distance_m: first.distance_m, times: [], total: first.time_sec, rest: first.seconds };
  }
  const times = sets.flatMap((s) => (s.time_sec === undefined ? [] : [s.time_sec]));
  const total = times.length === sets.length ? Math.round(times.reduce((a, b) => a + b, 0) * 10) / 10 : undefined;
  return { runs: sets.reduce((n, s) => n + (s.reps ?? 1), 0), distance_m: first.distance_m, times, total, rest: first.seconds };
}
