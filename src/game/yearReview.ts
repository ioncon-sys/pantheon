import type { LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import { godForLevel, levelForXp, type God } from '../config/game';
import type { Seed } from '../seed/schema';
import { historyFor } from '../week/targets';
import type { WeekState } from '../week/events';
import { checkInSeries } from './checkins';
import { exerciseSeries, weeklyCompletion } from './progress';
import type { LoggedSet } from './stats';
import type { GameState } from './xp';

export interface Improvement {
  variant: string;
  name: string;
  from: number;
  to: number;
  /** Share of improvement in estimated 1RM, first session to best. */
  gain: number;
}

export interface YearSummary {
  weeksEnded: number;
  weeksComplete: number;
  adherence: number;
  tonnage: number;
  lostLb: number;
  sessions: number;
  prs: number;
  xp: number;
  level: number;
  god: God;
  bestStreak: number;
  improvements: Improvement[];
  bodyweight: { start: number; end?: number; checkIns: number };
  /** Current working load per variant, to carry into year two as baselines. */
  carryForward: { variant: string; name: string; load: number; reps: number }[];
}

const nameOf = (sets: LoggedSet[], variant: string) => {
  const s = sets.find((x) => x.variant === variant);
  return s ? `${s.exercise.split(/[,(]/)[0]!.trim()} · ${variant.endsWith('@home') ? 'Home' : 'Office'}` : variant;
};

/** SPEC 5.7: the year in numbers. Works part-way through the year too (it covers weeks that have ended). */
export function summarizeYear(seed: Seed, calendar: ProgramCalendar, state: WeekState, game: GameState, sets: LoggedSet[], today: LocalDate): YearSummary {
  const lastWeek = calendar.weekNumberOf(calendar.review) ?? 1;
  const ended = game.weeks.filter((w) => w.outcome !== 'open' && w.week <= lastWeek);
  const completion = weeklyCompletion(seed, calendar, state, today, Math.max(1, ended.length));
  const variants = [...new Set(sets.map((s) => s.variant))];
  // Carries, holds and sprints have their own measures; estimated 1RM is for reps-based lifts only.
  const typed = new Set(seed.sessions.flatMap((x) => x.items.filter((i) => i.type).map((i) => i.id)));

  const improvements = variants
    .map((v) => {
      const s = exerciseSeries(state, v, calendar);
      if (typed.has(v.split('@')[0]!) || !s.reps.every((r) => r > 0) || !s.load.every((l) => l > 0)) return { variant: v, name: '', from: 0, to: 0, gain: 0 };
      const from = s.e1rm[0] ?? 0;
      const to = Math.max(0, ...s.e1rm);
      return { variant: v, name: nameOf(sets, v), from: Math.round(from), to: Math.round(to), gain: from > 0 ? to / from - 1 : 0 };
    })
    .filter((i) => i.from > 0 && i.gain > 0)
    .sort((a, b) => b.gain - a.gain)
    .slice(0, 5);

  const carryForward = variants
    .flatMap((v) => {
      const h = historyFor(state, v, Infinity, calendar).filter((x) => !x.isDeload);
      const last = h.at(-1);
      const load = last ? Math.max(0, ...last.sets.map((x) => x.load ?? 0)) : 0;
      const reps = last ? Math.max(0, ...last.sets.filter((x) => (x.load ?? 0) === load).map((x) => x.reps ?? 0)) : 0;
      return load > 0 ? [{ variant: v, name: nameOf(sets, v), load, reps }] : [];
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  const checks = checkInSeries(state);
  const level = levelForXp(game.total);
  return {
    weeksEnded: ended.length,
    weeksComplete: ended.filter((w) => w.outcome === 'complete' || w.outcome === 'paused').length,
    adherence: ended.length ? completion.slice(0, ended.length).reduce((t, c) => t + c.value, 0) / ended.length : 0,
    tonnage: Math.round(sets.reduce((t, s) => t + s.tonnage, 0)),
    lostLb: Math.round(game.lost.reduce((t, l) => t + l.lb, 0)),
    sessions: game.events.filter((e) => e.type === 'session').length,
    prs: game.prs.length,
    xp: game.total,
    level,
    god: godForLevel(level),
    bestStreak: game.longestStreak,
    improvements,
    bodyweight: { start: seed.program.bodyweight_lb, end: checks.at(-1)?.avg7, checkIns: checks.length },
    carryForward,
  };
}
