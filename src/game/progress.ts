import type { LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import { epley } from '../engine/progression';
import type { Seed } from '../seed/schema';
import { locationKey, type WeekState } from '../week/events';
import { planWeek } from '../week/plan';
import { historyFor } from '../week/targets';
import { homeView } from '../week/views';
import type { LoggedSet } from './stats';

/** Tonnage for each week from 1 to `upTo`, zero-filled. */
export function weeklyTonnage(sets: LoggedSet[], calendar: ProgramCalendar, upTo: number): { week: number; value: number }[] {
  const by = new Map<number, number>();
  for (const s of sets) {
    const w = calendar.weekNumberOf(s.on);
    if (w !== null) by.set(w, (by.get(w) ?? 0) + s.tonnage);
  }
  return Array.from({ length: upTo }, (_, i) => ({ week: i + 1, value: Math.round(by.get(i + 1) ?? 0) }));
}

/** Week completion ratio (SPEC 4) for each week from 1 to `upTo`. */
export function weeklyCompletion(seed: Seed, calendar: ProgramCalendar, state: WeekState, today: LocalDate, upTo: number): { week: number; value: number }[] {
  return Array.from({ length: upTo }, (_, i) => {
    const w = i + 1;
    const plan = planWeek(seed, calendar, w, (id) => state.locations.get(locationKey(w, id)));
    return { week: w, value: homeView(plan, state, today, { kind: 'all' }, false).week.ratio };
  });
}

export interface ExerciseSeries {
  dates: LocalDate[];
  load: number[];
  e1rm: number[];
  reps: number[];
  seconds: number[];
}

/** Per-session numbers for one variant: top load, best e1RM, best reps and best hold. */
export function exerciseSeries(state: WeekState, variant: string, calendar: ProgramCalendar): ExerciseSeries {
  const h = historyFor(state, variant, Infinity, calendar);
  return {
    dates: h.map((s) => s.on),
    load: h.map((s) => Math.max(0, ...s.sets.map((x) => x.load ?? 0))),
    e1rm: h.map((s) => Math.max(0, ...s.sets.map((x) => (x.load ? epley(x.load, x.reps ?? 0) : 0)))),
    reps: h.map((s) => Math.max(0, ...s.sets.map((x) => x.reps ?? 0))),
    seconds: h.map((s) => Math.max(0, ...s.sets.map((x) => x.seconds ?? 0))),
  };
}
