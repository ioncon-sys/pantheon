import { diffDays, type LocalDate } from '../date/civil';
import type { ProgramCalendar } from '../date/program';
import type { GameState, WeekOutcome } from '../game/xp';
import type { LoggedSet } from '../game/stats';
import { sprintBlockFor } from '../program/yearMap';
import type { Seed } from '../seed/schema';
import { locationKey, type WeekState } from './events';
import { planWeek } from './plan';
import { homeView } from './views';
import { halveReps } from './rx';

export interface WeekReview {
  week: number;
  start: LocalDate;
  end: LocalDate;
  completion: number;
  essentials: number;
  done: number;
  total: number;
  missed: { session: string; exercise: string }[];
  skipped: { session: string; exercise: string }[];
  late: { session: string; days: number }[];
  excused: number;
  tonnage: number;
  /** Weight missed out on this week (SPEC: lost gains). */
  lostLb: number;
  prs: number;
  xp: number;
  outcome: WeekOutcome;
  streak: number;
  insight: string;
  next?: { week: number; isDeload: boolean; sprints?: string };
}

const words = ['zero', 'one', 'two', 'three', 'four', 'five', 'six'];
const days = (n: number) => `${words[n] ?? n} ${n === 1 ? 'day' : 'days'}`;

/** SPEC 5.5: the numbers for one week, and one line of plain English about it. */
export function reviewWeek(seed: Seed, calendar: ProgramCalendar, state: WeekState, game: GameState, sets: LoggedSet[], week: number, today: LocalDate): WeekReview {
  const plan = planWeek(seed, calendar, week, (id) => state.locations.get(locationKey(week, id)));
  const view = homeView(plan, state, today, { kind: 'all' }, false);
  const sessions = view.sections.flatMap((s) => s.sessions);
  const items = sessions.flatMap((s) => s.items.map((i) => ({ s, i })));

  const late = sessions
    .map((s) => {
      const dates = s.items.flatMap((i) => (i.record.completedOn ? [i.record.completedOn] : []));
      const last = dates.sort().at(-1);
      return { session: s.plan.template.name, days: last ? diffDays(s.plan.scheduledDate, last) : 0, all: s.items.every((i) => i.timing.kind === 'done' || i.timing.kind === 'substituted') };
    })
    .filter((x) => x.days > 0 && x.all)
    .map(({ session, days: d }) => ({ session, days: d }));
  const missed = items.filter(({ i }) => i.timing.kind === 'missed').map(({ s, i }) => ({ session: s.plan.template.name, exercise: i.plan.rx.exercise }));
  const skipped = items.filter(({ i }) => i.timing.kind === 'skipped').map(({ s, i }) => ({ session: s.plan.template.name, exercise: i.plan.rx.exercise }));
  const excused = items.filter(({ i }) => i.timing.kind === 'excused').length;
  const tonnage = Math.round(sets.filter((s) => s.on >= plan.week.start && s.on <= plan.week.end).reduce((t, s) => t + s.tonnage, 0));
  const prs = game.prs.filter((p) => p.week === week).length;
  const xp = game.events.filter((e) => e.week === week).reduce((t, e) => t + e.amount, 0);
  const result = game.weeks.find((w) => w.week === week);
  const outcome = result?.outcome ?? 'open';
  const streak = game.weeks.filter((w) => w.week <= week).reduce((n, w) => (w.outcome === 'complete' ? n + 1 : w.outcome === 'broken' ? 0 : n), 0);

  const nextNo = week + 1;
  const lastWeek = calendar.weekNumberOf(calendar.review) ?? nextNo;
  const sprintItem = seed.sessions.flatMap((s) => s.items).find((i) => i.type === 'sprint');
  const block = sprintItem?.blocks && sprintBlockFor(sprintItem.blocks, nextNo);
  const nextDeload = nextNo <= lastWeek && calendar.isDeload(nextNo);
  const sprints = block ? `${nextDeload ? halveReps(block.reps) : block.reps} × ${block.distance_m} m` : undefined;
  const next = nextNo <= lastWeek ? { week: nextNo, isDeload: nextDeload, sprints } : undefined;

  return {
    week,
    start: plan.week.start,
    end: plan.week.end,
    completion: view.week.ratio,
    essentials: view.essentials.ratio,
    done: view.week.done,
    total: view.week.total,
    missed,
    skipped,
    late,
    excused,
    tonnage,
    lostLb: Math.round(game.lost.filter((l) => l.week === week).reduce((t, l) => t + l.lb, 0)),
    prs,
    xp,
    outcome,
    streak,
    insight: insight({ late, missed, skipped, prs, outcome, streak, nextDeload: next?.isDeload ?? false, done: view.week.done }),
    next,
  };
}

/** One honest sentence, most useful first. Never shaming. */
export function insight(r: { late: { session: string; days: number }[]; missed: { session: string }[]; skipped: unknown[]; prs: number; outcome: WeekOutcome; streak: number; nextDeload: boolean; done?: number }): string {
  const worstLate = [...r.late].sort((a, b) => b.days - a.days)[0];
  if (r.outcome === 'complete' && r.prs > 0) return `Every item done and ${r.prs} personal ${r.prs === 1 ? 'record' : 'records'}. Streak: ${r.streak} ${r.streak === 1 ? 'week' : 'weeks'}.`;
  if (r.outcome === 'complete') return `Every item done. Streak: ${r.streak} ${r.streak === 1 ? 'week' : 'weeks'}.${r.nextDeload ? ' Next week is a deload: recover and come back stronger.' : ''}`;
  if (r.outcome === 'paused') return 'Everything else done around the time off. Your streak is paused, not broken.';
  if (r.missed.length && r.done === 0 && r.outcome !== 'open') {
    return 'Nothing logged this week. It happens: one session early next week gets the streak going again.';
  }
  if (r.missed.length) {
    const counts = new Map<string, number>();
    for (const m of r.missed) counts.set(m.session, (counts.get(m.session) ?? 0) + 1);
    const [top] = [...counts].sort((a, b) => b[1] - a[1]);
    return `${r.missed.length} ${r.missed.length === 1 ? 'item' : 'items'} left undone, ${counts.size === 1 ? 'all' : 'mostly'} in ${top![0]}. Short-on-time mode keeps the essentials when the week gets tight.`;
  }
  if (worstLate) return `${worstLate.session} was done ${days(worstLate.days)} late. It still counts: the week is the unit.`;
  if (r.skipped.length) return `${r.skipped.length} skipped. Everything else is done.`;
  return 'The week is still open. Anything done by Sunday counts.';
}
