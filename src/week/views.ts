import type { LocalDate } from '../date/civil';
import { itemTiming, type ItemTiming } from '../date/timing';
import { minutesFor } from './estimate';
import { PENDING, type ItemRecord, type WeekState } from './events';
import type { Area } from '../seed/schema';
import type { ItemPlan, SessionPlan, WeekPlan } from './plan';

export type Filter = { kind: 'all' } | { kind: 'today' } | { kind: 'session'; sessionId: string };

/** Narrowing on top of the filter. The week's own totals never change with it. */
export interface Narrow {
  area?: Area;
  /** Only what is still to do: done, skipped and excused items are left out. */
  leftOnly?: boolean;
}

export interface ItemView {
  plan: ItemPlan;
  record: ItemRecord;
  timing: ItemTiming;
}

export type SectionId = 'overdue' | 'today' | 'upcoming' | 'missed' | 'done';

export interface SessionView {
  plan: SessionPlan;
  /** Items shown (priority 1 only in short-on-time mode). */
  items: ItemView[];
  /** Items collapsed by short-on-time mode. Never hidden for good. */
  collapsed: ItemView[];
  section: SectionId;
  doneCount: number;
  countable: number;
  daysLate: number;
  minutesLeft: number;
}

export interface Completion {
  done: number;
  total: number;
  /** 0 to 1. A week with nothing countable is complete. */
  ratio: number;
}

export interface HomeView {
  sections: { id: SectionId; sessions: SessionView[] }[];
  week: Completion;
  essentials: Completion;
  minutesLeft: number;
  weekEnded: boolean;
}

export const isPending = (v: ItemView) => v.timing.kind === 'due' || v.timing.kind === 'upcoming' || v.timing.kind === 'overdue';
const isDone = (v: ItemView) => v.timing.kind === 'done' || v.timing.kind === 'substituted';

/** SPEC 4: (done + substituted) / (total - excused). */
export function completion(items: readonly ItemView[]): Completion {
  const countable = items.filter((v) => v.timing.kind !== 'excused');
  const done = countable.filter(isDone).length;
  return { done, total: countable.length, ratio: countable.length ? done / countable.length : 1 };
}

function sectionFor(items: readonly ItemView[], scheduled: LocalDate, today: LocalDate, weekEnded: boolean): SectionId {
  if (items.some((v) => v.timing.kind === 'missed')) return 'missed';
  if (!items.some(isPending)) return 'done';
  if (weekEnded) return 'done';
  if (scheduled < today) return 'overdue';
  return scheduled === today ? 'today' : 'upcoming';
}

const ORDER: SectionId[] = ['overdue', 'today', 'upcoming', 'missed', 'done'];

export function homeView(plan: WeekPlan, state: WeekState, today: LocalDate, filter: Filter, shortOnTime: boolean, { area, leftOnly = false }: Narrow = {}): HomeView {
  const weekEnded = today > plan.week.end;
  const everything: ItemView[] = [];
  const all: SessionView[] = plan.sessions.flatMap((s) => {
    const whole = s.items.map((p): ItemView => {
      const record = state.items.get(p.key) ?? PENDING;
      return { plan: p, record, timing: itemTiming({ ...record, scheduledDate: p.scheduledDate, weekEnd: plan.week.end }, today) };
    });
    everything.push(...whole);
    const views = area ? whole.filter((v) => v.plan.template.area === area) : whole;
    if (!views.length || (leftOnly && !views.some(isPending))) return [];
    const listed = leftOnly ? views.filter(isPending) : views;
    const shown = shortOnTime ? listed.filter((v) => v.plan.template.priority === 1) : listed;
    const c = completion(views);
    const overdue = views.find((v) => v.timing.kind === 'overdue');
    return [{
      plan: s,
      items: shown,
      collapsed: shortOnTime ? listed.filter((v) => v.plan.template.priority !== 1) : [],
      section: sectionFor(views, s.scheduledDate, today, weekEnded),
      doneCount: c.done,
      countable: c.total,
      daysLate: overdue?.timing.kind === 'overdue' ? overdue.timing.daysLate : 0,
      minutesLeft: weekEnded ? 0 : minutesFor(s, shown.filter(isPending).map((v) => v.plan), plan.week.isDeload),
    }];
  });

  const visible = all.filter((s) => {
    switch (filter.kind) {
      case 'all':
        return true;
      case 'today':
        return s.section === 'overdue' || s.section === 'today';
      case 'session':
        return s.plan.template.id === filter.sessionId;
    }
  });

  return {
    sections: ORDER.map((id) => ({ id, sessions: visible.filter((s) => s.section === id) })).filter((x) => x.sessions.length),
    week: completion(everything),
    essentials: completion(everything.filter((v) => v.plan.template.priority === 1)),
    minutesLeft: visible.reduce((sum, s) => sum + s.minutesLeft, 0),
    weekEnded,
  };
}

/**
 * The one session whose Start button is the screen's main (gold) action: a session already begun,
 * else today's, else the first one still open in the order shown (overdue, then later).
 * Today's comes before overdue ones because the Overdue section starts folded shut, and the main
 * action should be in view. Every other Start is a quieter button, so a view never has two.
 */
export function leadSessionId(view: Pick<HomeView, 'sections'>): string | undefined {
  const open = view.sections.flatMap((x) => x.sessions).filter((s) => s.countable > 0 && s.doneCount < s.countable && s.section !== 'missed');
  const lead = open.find((s) => s.doneCount > 0) ?? open.find((s) => s.section === 'today') ?? open[0];
  return lead?.plan.template.id;
}
