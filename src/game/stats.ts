import type { LocalDate } from '../date/civil';
import type { Seed } from '../seed/schema';
import { prescriptionAt } from '../seed/variants';
import type { WeekState } from '../week/events';
import { sprintSummary } from '../week/sprintLog';
import type { GameState } from './xp';

export interface LoggedSet {
  on: LocalDate;
  at: number;
  variant: string;
  itemId: string;
  exercise: string;
  load: number;
  reps: number;
  /** load x reps, doubled for per-side work. */
  tonnage: number;
}

export interface Lifetime {
  tonnage: number;
  lostLb: number;
  reps: number;
  sets: number;
  sessions: number;
  prs: number;
  streak: number;
  longestStreak: number;
}

/** Every logged set in time order, with its tonnage. Bodyweight work counts its added load only (SPEC 10). */
export function loggedSets(seed: Seed, state: WeekState): LoggedSet[] {
  const items = new Map(seed.sessions.flatMap((s) => s.items.map((i) => [i.id, i] as const)));
  const out: LoggedSet[] = [];
  for (const r of state.items.values()) {
    if (r.status !== 'done' || !r.log || !r.completedOn) continue;
    const [itemId, location] = r.log.variant.split('@') as [string, 'home' | 'office'];
    const item = items.get(itemId);
    if (!item || item.type === 'sprint') continue;
    const rx = prescriptionAt(item, location);
    for (const s of r.log.sets) {
      const reps = s.reps ?? 0;
      const load = s.load ?? 0;
      out.push({ on: r.completedOn, at: r.at ?? 0, variant: r.log.variant, itemId, exercise: rx.exercise, load, reps, tonnage: load * reps * (rx.per_side ? 2 : 1) });
    }
  }
  return out.sort((a, b) => a.at - b.at);
}

export function lifetime(sets: LoggedSet[], game: GameState): Lifetime {
  return {
    tonnage: Math.round(sets.reduce((t, s) => t + s.tonnage, 0)),
    lostLb: Math.round(game.lost.reduce((t, l) => t + l.lb, 0)),
    reps: sets.reduce((t, s) => t + s.reps, 0),
    sets: sets.length,
    sessions: game.events.filter((e) => e.type === 'session').length,
    prs: game.prs.length,
    streak: game.streak,
    longestStreak: game.longestStreak,
  };
}

/** Tonnage per program week, for the weekly chart. */
export function tonnageByWeek(sets: LoggedSet[], weekOf: (d: LocalDate) => number | null): Map<number, number> {
  const m = new Map<number, number>();
  for (const s of sets) {
    const w = weekOf(s.on);
    if (w !== null) m.set(w, (m.get(w) ?? 0) + s.tonnage);
  }
  return m;
}

/** Sprint block times (all runs added up), oldest first (for the sub-30-second badge). */
export function sprintTimes(state: WeekState): { on: LocalDate; sec: number }[] {
  const out: { on: LocalDate; sec: number }[] = [];
  for (const r of state.items.values()) {
    const t = r.log ? sprintSummary(r.log.sets).total : undefined;
    if (r.status === 'done' && r.completedOn && t !== undefined && r.log?.variant.startsWith('sc_1@')) out.push({ on: r.completedOn, sec: t });
  }
  return out.sort((a, b) => a.on.localeCompare(b.on));
}
