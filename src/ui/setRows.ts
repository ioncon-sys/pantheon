import type { SetLog } from '../engine/progression';

/** One set (or sprint run) while it is being logged. */
export interface Row extends SetLog {
  done: boolean;
}

/** What a row measures: sprint run times, seconds held, metres carried, or reps. */
export type RowKind = 'sprint' | 'timed' | 'carry' | 'reps';

const n = (x: number) => String(Math.round(x * 10) / 10);

/**
 * The set to open after set `from` is ticked: the next one not yet done, else an earlier one
 * that was passed over, else none (everything is done and Save is the next step).
 */
export function nextOpen(rows: readonly Row[], from: number): number | undefined {
  const after = rows.findIndex((r, i) => i > from && !r.done);
  if (after >= 0) return after;
  const before = rows.findIndex((r, i) => i < from && !r.done);
  return before >= 0 ? before : undefined;
}

/** The first set still to do when the logger opens; none when every set is already logged. */
export const firstOpen = (rows: readonly Row[]): number | undefined => nextOpen(rows, -1);

/**
 * What a set still lacks before it can be ticked, in the words the Done button uses: "a weight",
 * "reps" or "seconds". Undefined when it is ready. A sprint run or a carry can be ticked as it is.
 */
export function rowNeeds(r: Row, kind: RowKind, needsLoad: boolean): string | undefined {
  if (needsLoad && r.load === undefined) return 'a weight';
  if (kind === 'reps' && r.reps === undefined) return 'reps';
  if (kind === 'timed' && r.seconds === undefined) return 'seconds';
  return undefined;
}

/** How weight counts for an exercise: not at all, as the load being lifted, or as extra on top of bodyweight. */
export type LoadRole = 'none' | 'main' | 'added';

/**
 * A folded set in one short line: "50 lb × 8", "8 reps", "8 reps + 5 lb", "45 s", "40 lb · 30 m",
 * "5.4 s". Empty when nothing is entered.
 */
export function rowSummary(r: Row, kind: RowKind, role: LoadRole): string {
  const load = role !== 'none' && r.load ? `${n(r.load)} lb` : '';
  if (kind === 'sprint') return r.time_sec !== undefined ? `${n(r.time_sec)} s` : '';
  if (kind === 'carry') return r.distance_m !== undefined ? [load, `${r.distance_m} m`].filter(Boolean).join(' · ') : load;
  const amount = kind === 'timed' ? (r.seconds !== undefined ? `${r.seconds} s` : '') : r.reps !== undefined ? `${r.reps} ${r.reps === 1 ? 'rep' : 'reps'}` : '';
  if (role === 'added' || kind === 'timed') return [amount, load && `+ ${load}`].filter(Boolean).join(' ');
  if (r.reps === undefined) return load;
  return load ? `${load} × ${r.reps}` : amount;
}

/**
 * Where a stepper starts when its box is empty: the same value on the set before, so the first
 * tap lands on what was just done. Nothing is filled in until that tap.
 */
export function seedFrom<K extends 'load' | 'reps' | 'seconds' | 'distance_m' | 'time_sec'>(rows: readonly Row[], i: number, field: K): number | undefined {
  for (let j = i - 1; j >= 0; j--) {
    const v = rows[j]![field];
    if (v !== undefined) return v;
  }
  return undefined;
}

/** "1:30" for a rest of 90 seconds. */
export const restClock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
