import { addDays, diffDays, isoWeekday, type LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import type { Seed } from '../seed/schema';
import { foldEvents, locationKey, PENDING, type PantheonEvent, type WeekState } from './events';
import { planWeek, type ItemPlan } from './plan';
import { homeView } from './views';

/**
 * SPEC 4 sick and injury pass: the pending items it covers. "The rest of today" is anything
 * still open up to today in this week; a date range adds everything scheduled through `until`.
 */
export function pendingThrough(seed: Seed, calendar: ProgramCalendar, state: WeekState, today: LocalDate, until: LocalDate): ItemPlan[] {
  const first = calendar.weekNumberOf(today) ?? 1;
  const last = Math.min(calendar.weekNumberOf(until) ?? first, calendar.weekNumberOf(calendar.review) ?? first);
  const out: ItemPlan[] = [];
  for (let w = first; w <= last; w++) {
    const plan = planWeek(seed, calendar, w, (id) => state.locations.get(locationKey(w, id)));
    for (const s of plan.sessions) {
      if (s.scheduledDate > until) continue;
      for (const i of s.items) if ((state.items.get(i.key) ?? PENDING).status === 'pending') out.push(i);
    }
  }
  return out;
}

/** Distinct scheduled days that were excused this program year ("4 excused days this year"). */
export function excusedDays(seed: Seed, calendar: ProgramCalendar, state: WeekState): number {
  const sessionOf = new Map(seed.sessions.flatMap((s) => s.items.map((i) => [i.id, s.id] as const)));
  const days = new Set<string>();
  for (const [key, r] of state.items) {
    if (r.status !== 'excused') continue;
    const week = Number(key.slice(1, key.indexOf(':')));
    const session = sessionOf.get(key.slice(key.indexOf(':') + 1));
    if (session) days.add(calendar.scheduledDate(session, week));
  }
  return days.size;
}

/**
 * Injury or pain excused across more than two weeks, still recent: time for a gentle nudge
 * towards a physiotherapist or doctor (SPEC 4). Gaps of over a week end a run.
 */
export function longInjury(state: WeekState, today: LocalDate): { days: number } | undefined {
  const dates = [...new Set([...state.items.values()].filter((r) => r.status === 'excused' && r.excuseReason === 'injury_or_pain' && r.excusedOn).map((r) => r.excusedOn!))].sort();
  const latest = dates.at(-1);
  if (!latest || diffDays(latest, today) > 3) return undefined;
  let start = latest;
  for (let i = dates.length - 2; i >= 0 && diffDays(dates[i]!, start) <= 7; i--) start = dates[i]!;
  const days = diffDays(start, latest);
  return days >= 14 ? { days } : undefined;
}

/**
 * SPEC 10 "week saved": the week reaches 100% on Saturday or Sunday after a slow start
 * (under half done by the end of Thursday).
 */
export function weekSaved(seed: Seed, calendar: ProgramCalendar, events: readonly PantheonEvent[], week: number): boolean {
  const plan = planWeek(seed, calendar, week);
  const thursday = addDays(plan.week.monday, 3);
  const thisWeek = events.filter((e) => e.week === week);
  const asOf = (day: LocalDate) => {
    const st = foldEvents(thisWeek.filter((e) => !('on' in e) || e.on <= day));
    const p = planWeek(seed, calendar, week, (id) => st.locations.get(locationKey(week, id)));
    return homeView(p, st, day, { kind: 'all' }, false).week.ratio;
  };
  const final = foldEvents(thisWeek);
  const done = [...final.items.values()].flatMap((r) => (r.completedOn ? [r.completedOn] : [])).sort();
  const finishedOn = done.at(-1);
  if (!finishedOn || isoWeekday(finishedOn) < 6 || finishedOn > plan.week.end) return false;
  return asOf(plan.week.end) === 1 && asOf(thursday) < 0.5;
}
