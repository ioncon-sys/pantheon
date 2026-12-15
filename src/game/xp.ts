import type { LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import { epley, type LoggedSession } from '../engine/progression';
import { LOST_GAINS_WEIGHT, STREAK_MULTIPLIERS, XP } from '../config/game';
import { lostGains, type LostGain } from './lost';
import { prescriptionAt } from '../seed/variants';
import type { Seed } from '../seed/schema';
import { locationKey, type ItemRecord, type WeekState } from '../week/events';
import { planWeek } from '../week/plan';
import { historyFor } from '../week/targets';

export type XpType = 'set' | 'exercise' | 'session' | 'week' | 'pr' | 'habit' | 'lifted' | 'lost';

export interface XpEvent {
  type: XpType;
  /** After the streak multiplier. */
  amount: number;
  base: number;
  on: LocalDate;
  week: number;
  ref: string;
}

export type WeekOutcome = 'complete' | 'paused' | 'broken' | 'open';

export interface WeekResult {
  week: number;
  outcome: WeekOutcome;
  /** Streak length entering this week; sets the multiplier. */
  streakBefore: number;
  multiplier: number;
}

export interface GameState {
  events: XpEvent[];
  total: number;
  weeks: WeekResult[];
  streak: number;
  longestStreak: number;
  /** PRs by variant: dates. */
  prs: { variant: string; on: LocalDate; week: number }[];
  lost: LostGain[];
}

const RESOLVED = new Set(['done', 'substituted', 'excused']);
const isDone = (r?: ItemRecord) => r?.status === 'done' || r?.status === 'substituted';

export function multiplierFor(streak: number): number {
  return STREAK_MULTIPLIERS.find((m) => streak >= m.weeks)?.multiplier ?? 1;
}

interface Best {
  load: number;
  e1: number;
  secs: number;
  dist: number;
  /** Most reps ever done at each load. */
  repsAt: Map<number, number>;
}

function measure(s: LoggedSession): Best {
  const repsAt = new Map<number, number>();
  for (const x of s.sets) repsAt.set(x.load ?? 0, Math.max(repsAt.get(x.load ?? 0) ?? 0, x.reps ?? 0));
  return {
    load: Math.max(0, ...s.sets.map((x) => x.load ?? 0)),
    e1: Math.max(0, ...s.sets.map((x) => (x.load ? epley(x.load, x.reps ?? 0) : 0))),
    secs: Math.max(0, ...s.sets.map((x) => x.seconds ?? 0)),
    dist: Math.max(0, ...s.sets.map((x) => x.distance_m ?? 0)),
    repsAt,
  };
}

/** Best reps ever at this load or heavier. */
const repsAtOrAbove = (b: Best, load: number) => Math.max(0, ...[...b.repsAt].filter(([l]) => l >= load).map(([, r]) => r));

const beats = (m: Best, b: Best) =>
  m.load > b.load || m.e1 > b.e1 + 1e-9 || m.secs > b.secs || m.dist > b.dist || [...m.repsAt].some(([l, r]) => r > repsAtOrAbove(b, l));

const merge = (a: Best, m: Best): Best => {
  const repsAt = new Map(a.repsAt);
  for (const [l, r] of m.repsAt) repsAt.set(l, Math.max(r, repsAt.get(l) ?? 0));
  return { load: Math.max(a.load, m.load), e1: Math.max(a.e1, m.e1), secs: Math.max(a.secs, m.secs), dist: Math.max(a.dist, m.dist), repsAt };
};

/**
 * Sessions that set a personal best: heavier, more reps at a load (or a lighter one),
 * a higher estimated 1RM, longer or further. The first session is the baseline, not a PR.
 */
export function personalRecords(history: LoggedSession[]): LoggedSession[] {
  const out: LoggedSession[] = [];
  let best: Best | undefined;
  for (const s of history) {
    const m = measure(s);
    if (best && beats(m, best)) out.push(s);
    best = best ? merge(best, m) : m;
  }
  return out;
}

/**
 * All XP, derived from the log (SPEC 10). Nothing is stored, so un-checking an item
 * removes its XP and late completion earns the same as on time.
 */
export function computeGame(seed: Seed, calendar: ProgramCalendar, state: WeekState, today: LocalDate): GameState {
  const lastWeek = Math.max(1, Math.min(calendar.weekNumberOf(calendar.review) ?? 1, calendar.weekNumberOf(today) ?? 1));
  const raw: Omit<XpEvent, 'amount'>[] = [];
  const weeks: WeekResult[] = [];
  let streak = 0;
  let longest = 0;

  // PRs per variant, across the whole log. Sessions carried over a reset (week 0) are the bar to beat, never PRs themselves.
  const variants = new Set([...state.items.values()].flatMap((r) => (r.log ? [r.log.variant] : [])));
  const prs = [...variants].flatMap((v) => personalRecords(historyFor(state, v, Infinity, calendar)).filter((s) => s.week > 0).map((s) => ({ variant: v, on: s.on, week: s.week })));
  for (const p of prs) raw.push({ type: 'pr', base: XP.personalRecord, on: p.on, week: p.week, ref: p.variant });

  for (let w = 1; w <= lastWeek; w++) {
    const plan = planWeek(seed, calendar, w, (id) => state.locations.get(locationKey(w, id)));
    const items = plan.sessions.flatMap((s) => s.items);
    for (const s of plan.sessions) {
      const recs = s.items.map((i) => ({ i, r: state.items.get(i.key) }));
      for (const { i, r } of recs) {
        if (!isDone(r) || !r!.completedOn) continue;
        const logged = r!.log?.sets.filter((x) => x.reps !== undefined || x.seconds !== undefined || x.distance_m !== undefined).length ?? 0;
        if (logged) raw.push({ type: 'set', base: XP.setLogged * logged, on: r!.completedOn, week: w, ref: i.key });
        const sides = r!.log && prescriptionAt(i.template, r!.log.variant.endsWith('@home') ? 'home' : 'office').per_side ? 2 : 1;
        const lb = i.template.type === 'sprint' ? 0 : (r!.log?.sets.reduce((t, x) => t + (x.load ?? 0) * (x.reps ?? 0), 0) ?? 0) * sides;
        if (lb > 0) raw.push({ type: 'lifted', base: (lb / 100) * XP.per100LbLifted, on: r!.completedOn, week: w, ref: i.key });
        raw.push({ type: 'exercise', base: XP.exerciseCompleted, on: r!.completedOn, week: w, ref: i.key });
      }
      const doneDates = recs.flatMap(({ r }) => (isDone(r) && r!.completedOn ? [r!.completedOn] : []));
      if (doneDates.length && recs.every(({ r }) => r && RESOLVED.has(r.status))) {
        raw.push({ type: 'session', base: XP.sessionCompleted, on: doneDates.sort().at(-1)!, week: w, ref: `w${w}:${s.template.id}` });
      }
    }
    const recs = items.map((i) => state.items.get(i.key));
    const complete = recs.every((r) => r && RESOLVED.has(r.status));
    const anyExcused = recs.some((r) => r?.status === 'excused');
    const dates = recs.flatMap((r) => (isDone(r) && r!.completedOn ? [r!.completedOn] : []));
    if (complete) raw.push({ type: 'week', base: XP.weekCompleted, on: dates.sort().at(-1) ?? plan.week.end, week: w, ref: `w${w}` });

    const ended = today > plan.week.end;
    const outcome: WeekOutcome = complete ? (anyExcused ? 'paused' : 'complete') : ended ? 'broken' : 'open';
    weeks.push({ week: w, outcome, streakBefore: streak, multiplier: multiplierFor(streak) });
    if (outcome === 'complete') streak++;
    else if (outcome === 'broken') streak = 0;
    longest = Math.max(longest, streak);
  }

  const lost = lostGains(seed, calendar, state, today);

  for (const h of state.habits.values()) raw.push({ type: 'habit', base: XP.habitCompleted, on: h.on, week: h.week, ref: `${h.on}:${h.habitId}` });

  const multOf = new Map(weeks.map((w) => [w.week, w.multiplier]));
  const events: XpEvent[] = raw.map((e) => ({ ...e, amount: Math.round(e.base * (multOf.get(e.week) ?? 1)) }));
  // Lost gains are not multiplied by the streak: the cost is the same in any week.
  for (const l of lost) {
    const base = -(l.lb / 100) * XP.per100LbLifted * LOST_GAINS_WEIGHT;
    if (base < 0) events.push({ type: 'lost', base, amount: Math.round(base), on: l.on, week: l.week, ref: l.key });
  }
  events.sort((a, b) => a.on.localeCompare(b.on));
  const total = Math.max(0, events.reduce((s, e) => s + e.amount, 0));
  return { events, total, weeks, streak, longestStreak: longest, prs, lost };
}

/** The first day cumulative XP reached `xp`, replaying events in date order. */
export function reachedOn(events: readonly XpEvent[], xp: number): LocalDate | undefined {
  if (xp <= 0) return undefined;
  let total = 0;
  for (const e of [...events].sort((a, b) => a.on.localeCompare(b.on))) {
    total = Math.max(0, total + e.amount);
    if (total >= xp) return e.on;
  }
  return undefined;
}

/** Average XP over the last four finished weeks. */
export function weeklyPace(events: readonly XpEvent[]): number {
  const last = Math.max(0, ...events.map((e) => e.week));
  const from = Math.max(1, last - 4);
  const weeks = last - from;
  if (weeks <= 0) return 0;
  return events.filter((e) => e.week >= from && e.week < last).reduce((t, e) => t + e.amount, 0) / weeks;
}
