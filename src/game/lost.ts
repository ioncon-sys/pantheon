import type { LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import type { Seed } from '../seed/schema';
import { locationKey, PENDING, type WeekState } from '../week/events';
import { planWeek } from '../week/plan';
import { targetFor, variantInfo } from '../week/targets';

export interface LostGain {
  key: string;
  week: number;
  /** When the loss became final: the skip, or the Sunday the week ended. */
  on: LocalDate;
  exercise: string;
  lb: number;
}

/**
 * "Lost gains": the full prescribed weight of every item missed when its week ended, or skipped.
 * Excused items (sick or hurt) are never lost. An exercise with no history has no known weight,
 * so it costs 0 lb: the app never guesses.
 */
export function lostGains(seed: Seed, calendar: ProgramCalendar, state: WeekState, today: LocalDate): LostGain[] {
  const lastWeek = Math.min(calendar.weekNumberOf(today) ?? 0, calendar.weekNumberOf(calendar.review) ?? 0);
  const out: LostGain[] = [];
  for (let w = 1; w <= lastWeek; w++) {
    const plan = planWeek(seed, calendar, w, (id) => state.locations.get(locationKey(w, id)));
    const ended = today > plan.week.end;
    for (const session of plan.sessions) {
      for (const item of session.items) {
        const r = state.items.get(item.key) ?? PENDING;
        const lost = r.status === 'skipped' || (r.status === 'pending' && ended);
        if (!lost) continue;
        const info = variantInfo(item, session, seed);
        const t = targetFor(item, info, state, seed, calendar, plan.week.end);
        const reps = t?.status === 'set' && t.load && t.reps ? t.reps.reduce((a, b) => a + b, 0) : 0;
        const lb = (t?.load ?? 0) * reps * (item.rx.per_side ? 2 : 1);
        out.push({ key: item.key, week: w, on: r.status === 'skipped' && today < plan.week.end ? today : plan.week.end, exercise: item.rx.exercise, lb });
      }
    }
  }
  return out;
}
